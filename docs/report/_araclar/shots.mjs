// Final raporunun ekran görüntülerini üretir (docs/report/sekiller/final/).
// Ön koşul: veritabanı Docker'da açık, API (4000) ve arayüz (5173) çalışıyor (npm run dev).
// Kullanım, proje kökünde:
//   node docs/report/_araclar/shots.mjs            seed'i yeniden yükler, senaryoyu kurar, bütün ekranları çeker
//   node docs/report/_araclar/shots.mjs --email <Ethereal önizleme adresi>   yalnızca e-posta görüntüsü
// Hesaplar ve şifre seed'deki geliştirme hesaplarıdır (backend/prisma/seed-data.ts).
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { withBrowser } from "./cdp.mjs";

const ROOT = resolve(import.meta.dirname, "../../..");
const OUT = resolve(ROOT, "docs/report/sekiller/final");
const API = "http://localhost:4000/api";
const WEB = "http://localhost:5173";
const PASSWORD = "Demo.Sifre1";
mkdirSync(OUT, { recursive: true });
const out = (name) => resolve(OUT, name);

const emailArg = process.argv.indexOf("--email");
if (emailArg > 0) {
  const url = process.argv[emailArg + 1];
  await withBrowser(async (p) => {
    await p.viewport(900, 1000, 2);
    await p.goto(url, { settle: 2500 });
    await p.shot(out("f_email.png"), { fullPage: true });
  });
  execSync(`python "${resolve(import.meta.dirname, "kirp.py")}"`, { stdio: "inherit" });
  process.exit(0);
}

async function api(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}
const login = async (email) =>
  (await api("POST", "/auth/login", { body: { email, password: PASSWORD } })).token;

// Seed'deki bağışçı adı → e-posta
const seedSrc = readFileSync(resolve(ROOT, "backend/prisma/seed-data.ts"), "utf8");
const emailOf = Object.fromEntries(
  [...seedSrc.matchAll(/donor\("([^"]+)", "([^"]+)"/g)].map(([, name, user]) => [
    name,
    `${user}@seed.test`,
  ]),
);

console.log("1. Seed yeniden yükleniyor");
execSync("npm run db:seed", { cwd: ROOT, stdio: "ignore" });

console.log("2. Senaryo kuruluyor");
const requester = await login("demo.talep@seed.test");
const admin = await login("admin@seed.test");

const BALCALI = { latitude: 37.0602, longitude: 35.3597 };
const R1 = (
  await api("POST", "/requests", {
    token: requester,
    body: {
      patientBloodType: "A_POS",
      unitsNeeded: 2,
      hospitalName: "Çukurova Üniversitesi Balcalı Hastanesi",
      urgency: "critical",
      ...BALCALI,
    },
  })
).request;
const m1 = await api("GET", `/requests/${R1.id}/matches`, { token: requester });

// Bir bağışçı kabul, bir bağışçı ret eder (panel ucu; e-postadaki bağlantıyla aynı servis)
async function respond(rank, answer) {
  const match = m1.matches.find((m) => m.rank === rank);
  const token = await login(emailOf[match.donor.name]);
  const mine = await api("GET", "/donors/me/matches", { token });
  const own = mine.matches.find((x) => x.request.id === R1.id);
  await api("POST", `/matches/${own.id}/respond`, { token, body: { answer } });
  return { token, name: match.donor.name };
}
const accepted = await respond(1, "accept");
const declined = await respond(3, "decline");

// 2. sıradaki bağışçı yanıt vermedi: panelinde kabul / ret butonları görünür (F9)
const waitingMatch = m1.matches.find((m) => m.rank === 2);
const waiting = {
  token: await login(emailOf[waitingMatch.donor.name]),
  name: waitingMatch.donor.name,
};

const R2 = (
  await api("POST", "/requests", {
    token: requester,
    body: {
      patientBloodType: "O_NEG",
      unitsNeeded: 1,
      hospitalName: "Seyhan Devlet Hastanesi",
      urgency: "normal",
      latitude: 36.9864,
      longitude: 35.3175,
    },
  })
).request;
await api("PATCH", `/requests/${R2.id}/status`, {
  token: requester,
  body: { status: "cancelled" },
});
const R3 = (
  await api("POST", "/requests", {
    token: requester,
    body: {
      patientBloodType: "B_POS",
      unitsNeeded: 1,
      hospitalName: "Adana Şehir Hastanesi",
      urgency: "high",
      latitude: 37.0094,
      longitude: 35.3585,
    },
  })
).request;

const summary = {
  R1: { id: R1.id, searchRadiusKm: R1.searchRadiusKm, matchCount: R1.matchCount },
  R1matches: m1.matches.map((m) => ({
    rank: m.rank,
    name: m.donor.name,
    bloodType: m.donor.bloodType,
    status: m.status,
    distanceKm: m.distanceKm,
    roadDistanceKm: m.roadDistanceKm,
    roadDurationMin: m.roadDurationMin,
    source: m.distanceSource,
  })),
  accepted: accepted.name,
  declined: declined.name,
  R2: R2.id,
  R3: { id: R3.id, searchRadiusKm: R3.searchRadiusKm, matchCount: R3.matchCount },
};
writeFileSync(out("_senaryo.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

console.log("3. Ekranlar çekiliyor");
await withBrowser(async (p) => {
  const asUser = async (token) => {
    await p.goto(WEB + "/", { settle: 300 });
    await p.eval(
      token
        ? `localStorage.setItem("bdm.token", ${JSON.stringify(token)})`
        : `localStorage.clear()`,
    );
  };

  await p.viewport(1100, 820, 2);
  await asUser(null);
  await p.goto(WEB + "/");
  await p.shot(out("f_home.png"));

  await p.goto(WEB + "/login");
  await p.waitText("Giriş");
  await p.shot(out("f_login.png"));

  await p.goto(WEB + "/register");
  await p.idle(1500);
  await p.shot(out("f_register.png"), { fullPage: true });

  await p.goto(WEB + "/respond?result=accepted&hospital=" + encodeURIComponent(R1.hospitalName));
  await p.shot(out("f_respond.png"));

  // E-postadaki bağlantının açtığı onay sayfası (#127). Görüntü için örnek token yeterli;
  // durum yalnızca butona basılınca değişir.
  await p.goto(
    WEB +
      "/respond/confirm?token=ornek&answer=accept&hospital=" +
      encodeURIComponent(R1.hospitalName),
  );
  await p.idle(800);
  await p.shot(out("f_respond_confirm.png"));

  // Talep eden
  await asUser(requester);
  await p.goto(WEB + "/requests/new");
  await p.eval(`(() => {
    const set = (id, v) => { const e = document.getElementById(id);
      const proto = e.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(e, v);
      e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
      e.dispatchEvent(new Event("change", { bubbles: true })); };
    set("patientBloodType", "A_POS"); set("unitsNeeded", "2");
    set("hospitalName", "Çukurova Üniversitesi Balcalı Hastanesi");
    // Aciliyet radyo düğmeleriyle seçilir (#133 arayüz yenilemesi).
    document.querySelector('input[name="urgency"][value="critical"]').click();
    const b = [...document.querySelectorAll("button")].find(b => b.textContent.includes("Balcalı"));
    if (b) b.click();
  })()`);
  await p.idle(2000);
  await p.shot(out("f_create.png"), { fullPage: true });

  await p.goto(WEB + "/requests");
  await p.waitText("Taleplerim");
  await p.idle(1000);
  await p.shot(out("f_my_requests.png"), { fullPage: true });

  await p.goto(WEB + `/requests/${R1.id}`);
  await p.waitText("Eşleşen Bağışçılar");
  await p.idle(3000);
  await p.shot(out("f_request_detail.png"), { fullPage: true });

  // Bağışçı (kabul eden)
  await asUser(accepted.token);
  await p.goto(WEB + "/donor");
  await p.waitText("Gelen Talepler");
  await p.idle(3000);
  await p.shot(out("f_donor.png"), { fullPage: true });

  // Bağışçı (henüz yanıt vermemiş): gelen talepte kabul / ret butonları (F9)
  await asUser(waiting.token);
  await p.goto(WEB + "/donor");
  await p.waitText("Gelen Talepler");
  await p.idle(3000);
  await p.shot(out("f_donor_incoming.png"), { fullPage: true });

  // Yönetici
  await asUser(admin);
  await p.goto(WEB + "/admin");
  await p.waitText("Yönetim Paneli");
  await p.idle(2500);
  await p.shot(out("f_admin.png"), { fullPage: true });

  // İngilizce arayüz (I18N): dil seçimi localStorage'da "bdm.lang"
  await asUser(requester);
  await p.eval(`localStorage.setItem("bdm.lang", "en")`);
  await p.goto(WEB + `/requests/${R1.id}`);
  await p.idle(4000);
  await p.shot(out("f_request_detail_en.png"), { fullPage: true });
  await p.eval(`localStorage.setItem("bdm.lang", "tr")`); // sonraki ekranlar yine Türkçe

  // Mobil
  await asUser(null);
  await p.viewport(390, 844, 3, true);
  await p.goto(WEB + "/");
  await p.shot(out("f_mobile_home.png"));
  await asUser(requester);
  await p.goto(WEB + `/requests/${R1.id}`);
  await p.waitText("Eşleşen Bağışçılar");
  await p.idle(3000);
  await p.shot(out("f_mobile_detail.png"));
});
execSync(`python "${resolve(import.meta.dirname, "kirp.py")}"`, { stdio: "inherit" });
console.log(
  "Bitti. E-posta görüntüsü için API günlüğündeki Ethereal adresiyle --email çalıştırın.",
);
