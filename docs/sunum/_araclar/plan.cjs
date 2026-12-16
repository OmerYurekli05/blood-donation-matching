const fs = require("fs");
const d = require("docx");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
  HeadingLevel,
  AlignmentType,
  LevelFormat,
  BorderStyle,
  PageBreak,
  Footer,
  PageNumber,
} = d;
const { P, slides, qa, DEPLOY_URL } = require("./icerik.cjs");
const out = process.argv[2];

const sec = (t) => {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
};
const fmt = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
const FONT = "Calibri";
const run = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const para = (children, o = {}) =>
  new Paragraph({
    children: Array.isArray(children) ? children : [run(children)],
    spacing: { after: 100 },
    ...o,
  });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(t)] });
const bullet = (children) =>
  new Paragraph({
    numbering: { reference: "b", level: 0 },
    children: Array.isArray(children) ? children : [run(children)],
    spacing: { after: 60 },
  });
const label = (l, t, color = "374151") => para([run(l + " ", { bold: true, color }), run(t)]);
const en = (t) =>
  para([run("EN  ", { bold: true, color: "1D4ED8", size: 20 }), run(t, { size: 24 })], {
    spacing: { after: 80, line: 300 },
  });
const tr = (t) =>
  para(
    [
      run("TR  ", { bold: true, color: "6B7280", size: 20 }),
      run(t, { italics: true, color: "4B5563", size: 21 }),
    ],
    { spacing: { after: 200 } },
  );

const border = { style: BorderStyle.SINGLE, size: 4, color: "D1D5DB" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(widths, rows, headFill = "B91C1C") {
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map(
      (r, i) =>
        new TableRow({
          tableHeader: i === 0,
          children: r.map(
            (c, j) =>
              new TableCell({
                width: { size: widths[j], type: WidthType.DXA },
                borders,
                shading:
                  i === 0
                    ? { fill: headFill, type: ShadingType.CLEAR, color: "000000" }
                    : undefined,
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      run(String(c), {
                        bold: i === 0,
                        color: i === 0 ? "FFFFFF" : "111827",
                        size: 20,
                      }),
                    ],
                  }),
                ],
              }),
          ),
        }),
    ),
  });
}

const talk = slides.filter((s) => !s.divider);
const whoLabel = (s) => (s.id === "demo" ? "Deniz Sevdi + Barış Ay" : P[s.who].name);
let t = 0;
const timeline = [["Slayt", "Başlık", "Konuşmacı", "Süre", "Başlangıç"]];
for (const s of slides) {
  if (s.divider) {
    timeline.push([s.no, `(geçiş) ${s.title}`, P[s.who].name, "–", fmt(t)]);
    continue;
  }
  timeline.push([s.no, s.title, whoLabel(s), s.time, fmt(t)]);
  t += sec(s.time);
}
const total = t;
const per = {};
for (const s of talk) per[s.who] = (per[s.who] || 0) + sec(s.time);

const children = [];
children.push(
  new Paragraph({
    heading: HeadingLevel.TITLE,
    children: [run("CEN317 Final Sunumu: Konuşma Planı")],
  }),
);
children.push(
  para([
    run("Takım 49 · Blood Donation Matching System · Sunum: 25 Aralık 2026 (saat duyurulacak)", {
      color: "4B5563",
    }),
  ]),
);
children.push(
  para([
    run(
      "Bu belge düzenlenebilir. İngilizce metin (EN) sunumda söylenecek; altındaki Türkçe (TR) anlamı içindir, okunmaz. Metni ezberlemek gerekmez; anlamı bilip kendi cümlelerinizle söylemek daha doğal olur. Slayt dosyası: docs/sunum/CEN317_Final_Sunum_49.pptx. Her slaydın konuşmacı notunda aynı İngilizce metin ve Türkçesi var (PowerPoint'te Sunucu Görünümü ile ekranda okunabilir).",
      { size: 21 },
    ),
  ]),
);

children.push(h1("1. Hocanın istekleri"));
[
  ["Sunum tarihi: ", "25 Aralık 2026. Saatler daha sonra duyurulacak."],
  ["Süre: ", "15 dakika sunum + 5 dakika soru–cevap. Planımız 14 dakika; 1 dakika pay bırakıldı."],
  [
    "Ne sunulacak: ",
    "Raporun kendisi değil; rapordan ve projeden hazırlanmış ayrı bir sunum dosyası. Bu sunum hem rapordaki sonuçları (deney, testler) hem de çalışan sistemi (ekranlar, canlı demo) gösteriyor.",
  ],
  ["Katılım: ", "Bütün takım üyeleri sunumda olacak. Planda dört kişinin de konuşma bölümü var."],
  [
    "Final raporu: ",
    'PDF olarak 18 Aralık 2026, 23.59\'a kadar cen317engineeringdesign@gmail.com adresine gönderilecek. E-posta konusu yalnızca "49. Takım" olacak; proje konusu kesinlikle yazılmayacak. Yalnızca .pdf ya da .docx kabul ediliyor.',
  ],
].forEach(([a, b]) => children.push(bullet([run(a, { bold: true }), run(b)])));

children.push(h1("2. Zaman çizelgesi"));
children.push(
  para(
    `Toplam konuşma süresi ${fmt(total)}; 15 dakikaya ${fmt(900 - total)} pay kalıyor. Geçiş slaytlarında (kırmızı, büyük numaralı) konuşulmaz; bir sonraki konuşmacı öne çıkarken gösterilir. Süre aşılırsa demo 1:30'a kısaltılır.`,
  ),
);
children.push(table([800, 3926, 2100, 1000, 1200], timeline));
children.push(para(""));
children.push(
  para([
    run("Kişi başı süre: ", { bold: true }),
    run(
      Object.entries(per)
        .map(([k, v]) => `${P[k].name} ${fmt(v)}`)
        .join(" · ") +
        ". Demo (2:00) Deniz'in süresine yazıldı; Barış da demoda bağışçı tarafını kullanıyor.",
    ),
  ]),
);

children.push(h1("3. Kim ne sunuyor, ne yapmalı"));
const roles = [
  [
    "omer",
    "Açılış (1–3, 5–6) ve admin–yayına alma (22)",
    "Sorun, çözüm, ekip ve çalışma düzeni, sistem mimarisi (backend, veritabanı, API); admin paneli, Docker ve yayına alma; soru–cevabı yönetme.",
    [
      "Sunum bilgisayarını, slaytın PDF yedeğini ve USB'yi getir.",
      "Demo için sistem çalışır halde olsun (yerelde Docker Compose ya da yayındaki adres) ve seed verisi yüklü olsun.",
      "Yayın adresi hazır olunca slayt 22'ye ve 8. sorunun cevabına eklenecek.",
      'Soru–cevapta soruyu dinle ve ilgili kişiye yönlendir ("Eda can answer this.").',
    ],
  ],
  [
    "eda",
    "Eşleştirme ve mesafe (7–12) + sınırlar ve sonraki adımlar (24)",
    "Uyumluluk matrisi, uygunluk kuralları ve yarıçap, puan ve OSRM, örnek çalışma, mesafe deneyi; sistemin sınırları ve gelecek planı.",
    [
      "Sayıları iyi öğren: 0.60 / 0.25 / 0.15, K = 3 × ünite, 5 → 10 → 25 → 50 km, 1,57 kat, 8/8, 2/8, 140 ms.",
      '"Ağırlıkları nasıl seçtiniz?" ve "50 km\'de kimse yoksa?" sorularına hazır ol.',
    ],
  ],
  [
    "baris",
    "Zorunlu gereksinimler (4), bildirim ve cevaplar (13–16), sonuçlar (23) + demoda bağışçı",
    "Hocanın üç zorunlu gereksinimi ve kimin anlatacağı; eşleşme durumları, e-posta ve tek tıkla cevap, onay adımı, gizlilik, talep edene e-posta, bağış kaydı; sonuçlar (485 test).",
    [
      "Demoda bağışçı tarayıcısını kullan; provada 1. sıraya çıkan bağışçının hesabıyla önceden giriş yap.",
      "Onay adımının nedenini (e-posta güvenlik programları bağlantıları kendiliğinden açar) kısaca anlatabilecek ol.",
    ],
  ],
  [
    "deniz",
    "Arayüz ve canlı demo (17–21) + kapanış (25)",
    "Kayıt ve talep formu, sonuç haritası, bağışçı paneli, İngilizce arayüz, mobil; canlı demoyu yönetme; teşekkür ve soru–cevaba geçiş.",
    [
      "Demoda talep eden tarayıcısını kullan; formu önceden bir kez dene.",
      'Demo bozulursa "We have screenshots of the same flow" deyip 18–20. slaytlara dön.',
    ],
  ],
];
for (const [k, part, what, todo] of roles) {
  children.push(h2(`${P[k].name}: ${part}`));
  children.push(label("Anlattığı:", what));
  todo.forEach((x) => children.push(bullet(x)));
}

children.push(new Paragraph({ children: [new PageBreak()] }));
children.push(h1("4. Slayt slayt konuşma metni"));
t = 0;
for (const s of slides) {
  if (s.divider) {
    children.push(h2(`Slayt ${s.no}: geçiş · ${s.title}`));
    children.push(
      para([
        run(`Konuşma yok. ${P[s.who].name} öne çıkar; slayt gösterilirken bir sonrakine geçilir.`, {
          color: "6B7280",
          italics: true,
        }),
      ]),
    );
    continue;
  }
  children.push(h2(`Slayt ${s.no}: ${s.title}`));
  children.push(
    para([
      run(`${whoLabel(s)} · ${s.time} · başlangıç ${fmt(t)}`, {
        bold: true,
        color: P[s.who].color,
      }),
    ]),
  );
  t += sec(s.time);
  children.push(label("Yapılacak:", s.do, "991B1B"));
  children.push(en(s.en));
  children.push(tr(s.tr));
}

children.push(h1("5. Demo planı"));
[
  "Önceden: sistem çalışıyor (yerelde Docker Compose ya da yayındaki adres), seed verisi yüklü. İki tarayıcı penceresi açık ve giriş yapılmış: Deniz talep eden (demo.talep@seed.test), Barış bağışçı. Şifre seed dosyasındaki geliştirme şifresi.",
  "Yeni talepte 1. sıraya çıkan bağışçı değişebilir. Provada hangi bağışçının 1. çıktığına bakın; Barış o hesapla giriş yapsın.",
  "İnternet ya da OSRM cevap vermezse sistem kuş uçuşu mesafeye döner ve rota çizilmez. Bu normaldir; Eda'nın anlattığı yedek davranıştır, söylenip devam edilir.",
  "Yayındaki sürümde e-postalar günlüğe yazılır; bu yüzden demoda cevap bağışçı panelinden verilir (e-postadaki bağlantı değil).",
  "Demo hiç açılmazsa 18–20. slaytlardaki ekran görüntüleriyle aynı akış anlatılır. Önceden 1–2 dakikalık bir ekran kaydı almak iyi bir yedek olur.",
].forEach((x) => children.push(bullet(x)));

children.push(h1("6. Olası sorular ve cevaplar"));
children.push(
  para(
    'Soru gelince Ömer soruyu ilgili kişiye yönlendirir. Cevaplar kısa tutulur; bilmediğiniz bir şey sorulursa dürüstçe "We did not test that, but we would…" diye başlayabilirsiniz.',
  ),
);
qa.forEach((x, i) => {
  children.push(h2(`${i + 1}. ${x.q}`));
  children.push(
    para([run(`Cevaplayan: ${P[x.who].name} · ${x.tr_q}`, { color: "6B7280", size: 20 })]),
  );
  children.push(en(x.a));
  children.push(tr(x.tr));
});

children.push(h1("7. Hazırlık kontrol listesi"));
[
  'Final raporu PDF olarak 18 Aralık 23.59\'dan önce gönderildi (konu: "49. Takım").',
  DEPLOY_URL
    ? `Yayın adresi slaytta ve cevaplarda: ${DEPLOY_URL}`
    : "Yayın adresi hazır olunca: slayt 22, konuşma metni (slayt 22) ve 8. soru güncellenecek.",
  "Slaytların PDF yedeği sunum bilgisayarında ve USB'de.",
  "En az bir tam prova yapıldı; süre 14 dakika civarında.",
  "Demo bilgisayarında sistem çalışıyor, iki hesap giriş yapmış, yedek ekran kaydı hazır.",
  "Herkes kendi sayılarını ve soru–cevaptaki kendi sorularını biliyor.",
].forEach((x) => children.push(bullet(x)));

const doc = new Document({
  creator: "Takım 49",
  title: "CEN317 Final Sunumu Konuşma Planı",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      {
        id: "Title",
        name: "Title",
        basedOn: "Normal",
        run: { font: FONT, size: 40, bold: true, color: "B91C1C" },
        paragraph: { spacing: { before: 0, after: 120 } },
      },
      {
        id: "Heading1",
        name: "Heading 1",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { font: FONT, size: 30, bold: true, color: "111827" },
        paragraph: { spacing: { before: 320, after: 140 }, keepNext: true, outlineLevel: 0 },
      },
      {
        id: "Heading2",
        name: "Heading 2",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { font: FONT, size: 25, bold: true, color: "111827" },
        paragraph: { spacing: { before: 240, after: 80 }, keepNext: true, outlineLevel: 1 },
      },
    ],
  },
  numbering: {
    config: [
      {
        reference: "b",
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 540, hanging: 270 } } },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
        },
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                run("Takım 49 · Konuşma planı · ", { size: 18, color: "6B7280" }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  size: 18,
                  color: "6B7280",
                  font: FONT,
                }),
              ],
            }),
          ],
        }),
      },
      children,
    },
  ],
});
Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync(out, b);
  console.log("ok", out, fmt(total));
});
