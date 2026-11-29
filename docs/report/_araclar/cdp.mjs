// Başsız Edge/Chrome'u DevTools protokolüyle (CDP) süren küçük yardımcı. Paket gerektirmez
// (Node'un yerleşik fetch ve WebSocket'i yeterli). Rapor şekillerini PNG olarak kaydetmek için.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function withBrowser(fn, { port = 9333 } = {}) {
  const exe = BROWSERS.find((p) => existsSync(p));
  if (!exe) throw new Error("Edge ya da Chrome bulunamadı.");
  const profile = mkdtempSync(join(tmpdir(), "bdm-shots-"));
  const proc = spawn(
    exe,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--lang=tr-TR",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  try {
    let version;
    for (let i = 0; i < 50 && !version; i++) {
      try {
        version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      } catch {
        await sleep(200);
      }
    }
    if (!version) throw new Error("Tarayıcıya bağlanılamadı.");
    const target = await (
      await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })
    ).json();
    const page = await openPage(target.webSocketDebuggerUrl);
    try {
      return await fn(page);
    } finally {
      page.close();
    }
  } finally {
    proc.kill();
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* Edge kapanırken klasörü kilitli tutabilir */
    }
  }
}

async function openPage(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const msgId = ++id;
      pending.set(msgId, { res, rej });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  const waitFor = (method, timeout = 30000) =>
    new Promise((res) => {
      const t = setTimeout(() => res(null), timeout);
      listeners.push((m) => {
        if (m.method === method) {
          clearTimeout(t);
          res(m.params);
        }
      });
    });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");

  // Açık ağ isteklerini sayarak harita karolarının yüklenmesini bekleyebilmek için
  const inflight = new Set();
  listeners.push((m) => {
    if (m.method === "Network.requestWillBeSent") inflight.add(m.params.requestId);
    if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed")
      inflight.delete(m.params.requestId);
  });

  const page = {
    send,
    async viewport(width, height, dpr = 2, mobile = false) {
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: dpr,
        mobile,
      });
    },
    async eval(expr) {
      const r = await send("Runtime.evaluate", {
        expression: expr,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.exceptionDetails)
        throw new Error(r.exceptionDetails.exception?.description ?? "eval hatası");
      return r.result.value;
    },
    async goto(url, { settle = 1500 } = {}) {
      const loaded = waitFor("Page.loadEventFired");
      await send("Page.navigate", { url });
      await loaded;
      await page.idle(settle);
    },
    // Ağ en az `quiet` ms boyunca boşta kalana kadar bekler (en fazla 20 sn).
    async idle(quiet = 1500) {
      const start = Date.now();
      let lastBusy = Date.now();
      while (Date.now() - start < 20000) {
        if (inflight.size > 0) lastBusy = Date.now();
        if (Date.now() - lastBusy >= quiet) break;
        await sleep(100);
      }
    },
    async waitText(text, timeout = 15000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const ok = await page.eval(
          `document.body && document.body.innerText.includes(${JSON.stringify(text)})`,
        );
        if (ok) return true;
        await sleep(200);
      }
      throw new Error(`Sayfada bulunamadı: ${text}`);
    },
    // file: PNG yolu. selector verilirse yalnızca o öğe; fullPage ise bütün sayfa.
    async shot(file, { selector, fullPage = false, pad = 0 } = {}) {
      const params = { format: "png", captureBeyondViewport: Boolean(selector || fullPage) };
      if (selector) {
        const box =
          await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)});
          if (!e) return null; const r = e.getBoundingClientRect();
          return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
        if (!box) throw new Error(`Öğe yok: ${selector}`);
        params.clip = {
          x: Math.max(0, box.x - pad),
          y: Math.max(0, box.y - pad),
          width: box.width + 2 * pad,
          height: box.height + 2 * pad,
          scale: 1,
        };
      } else if (fullPage) {
        const m = await send("Page.getLayoutMetrics");
        const size = m.cssContentSize ?? m.contentSize;
        params.clip = { x: 0, y: 0, width: size.width, height: size.height, scale: 1 };
      }
      const { data } = await send("Page.captureScreenshot", params);
      writeFileSync(file, Buffer.from(data, "base64"));
      console.log("  kaydedildi:", file);
    },
    close() {
      ws.close();
    },
  };
  return page;
}
