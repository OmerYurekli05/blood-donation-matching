// npm test çıktısını terminal görünümünde PNG'ye çevirir (Şekil 4.11).
// Kullanım: npm test > cikti.txt 2>&1 ; node docs/report/_araclar/testcikti.mjs cikti.txt
// Node.js uyarıları ve Vitest ipuçları atlanır (şekil başlığında belirtilir); diğer satırlar olduğu gibi kalır.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { withBrowser } from "./cdp.mjs";

// ANSI renk kodları (ESC [ ... m) temizlenir
const ANSI = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");
const raw = readFileSync(process.argv[2], "utf8").replace(ANSI, "");
const lines = raw
  .split(/\r?\n/)
  .filter((l) => !/ExperimentalWarning|--trace-warnings|Isolate|isolate: false/.test(l))
  .join("\n")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const body = esc(lines)
  .replace(/(Test Files|Tests)(\s+)(\d+ passed)/g, '$1$2<b style="color:#4ade80">$3</b>')
  .replace(/^(&gt; .*)$/gm, '<span style="color:#93c5fd">$1</span>');
const page = resolve(import.meta.dirname, "_test.html");
writeFileSync(
  page,
  `<html><body style="margin:0"><pre id="t" style="margin:0;padding:18px 22px;background:#1e1e1e;color:#e5e5e5;font:14px/1.45 Consolas,monospace;width:860px;white-space:pre-wrap">${body}</pre></body></html>`,
);
await withBrowser(async (p) => {
  await p.viewport(920, 800, 2);
  await p.goto(pathToFileURL(page).href, { settle: 300 });
  await p.shot(resolve(import.meta.dirname, "../sekiller/final/f_tests.png"), { selector: "#t" });
});
