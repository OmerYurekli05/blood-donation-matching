const fs = require("fs");
const pptxgen = require("pptxgenjs");
const { P, slides, URL_TEXT, DEPLOY_URL } = require("./icerik.cjs");

const OUT = process.argv[2];
const FIG = "C:/Users/ASUS/blood-donation-matching/docs/report/";
const IMG = __dirname.replace(/\\/g, "/") + "/img/";
const RED = "991B1B",
  DARK = "450A0A",
  INK = "1F2937",
  SUB = "6B7280",
  PINK = "FDF2F2",
  LINE = "E5E7EB",
  GREEN = "047857",
  WHITE = "FFFFFF";
const FONT = "Segoe UI",
  BOLD = "Segoe UI Semibold";

const dims = (p) => {
  const b = fs.readFileSync(p);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "Blood Donation Matching System – Team 49";

const R = pres.shapes;
const txt = (s, text, o) => s.addText(text, { fontFace: FONT, color: INK, margin: 0, ...o });
const box = (s, x, y, w, h, fill, o = {}) =>
  s.addShape(R.ROUNDED_RECTANGLE, {
    x,
    y,
    w,
    h,
    fill: { color: fill },
    line: { color: o.line || fill, width: o.lw || 1 },
    rectRadius: o.r ?? 0.12,
    ...(o.shadow
      ? { shadow: { type: "outer", color: "000000", opacity: 0.12, blur: 8, offset: 2, angle: 90 } }
      : {}),
  });
// görüntüyü kutuya oranını koruyarak sığdır; gölgeli kart çerçevesi
function pic(s, path, x, y, w, h, o = {}) {
  const d = dims(path),
    r = Math.min(w / d.w, h / d.h),
    iw = d.w * r,
    ih = d.h * r;
  const ix = o.align === "left" ? x : x + (w - iw) / 2,
    iy = o.valign === "top" ? y : y + (h - ih) / 2;
  if (o.frame !== false)
    box(s, ix - 0.04, iy - 0.04, iw + 0.08, ih + 0.08, WHITE, {
      line: LINE,
      shadow: true,
      r: 0.06,
    });
  s.addImage({ path, x: ix, y: iy, w: iw, h: ih });
  return { x: ix, y: iy, w: iw, h: ih };
}
const caption = (s, t, x, y, w) =>
  txt(s, t, { x, y, w, h: 0.3, fontSize: 12, color: SUB, align: "center" });

const SECTION = {
  omer: "INTRODUCTION",
  eda: "MATCHING",
  baris: "NOTIFICATION",
  deniz: "INTERFACE",
};
function frame(s, sl, section) {
  s.background = { color: WHITE };
  const p = P[sl.who];
  txt(s, (section || SECTION[sl.who]).toUpperCase(), {
    x: 0.6,
    y: 0.38,
    w: 8,
    h: 0.3,
    fontSize: 12,
    bold: true,
    color: RED,
    charSpacing: 3,
  });
  txt(s, sl.title, { x: 0.6, y: 0.68, w: 12.1, h: 0.75, fontSize: 30, fontFace: BOLD, color: INK });
  // alt bilgi: konuşmacı + sayfa
  s.addShape(R.OVAL, {
    x: 0.6,
    y: 7.0,
    w: 0.16,
    h: 0.16,
    fill: { color: p.color },
    line: { color: p.color },
  });
  txt(s, p.name, { x: 0.85, y: 6.93, w: 5, h: 0.3, fontSize: 11, color: SUB });
  txt(s, `Team 49 · Blood Donation Matching System · ${sl.no}`, {
    x: 6.7,
    y: 6.93,
    w: 6.03,
    h: 0.3,
    fontSize: 11,
    color: SUB,
    align: "right",
  });
}
function bulletList(s, items, x, y, w, h, size = 18, color = INK) {
  s.addText(
    items.map((t, i) => ({
      text: t,
      options: { bullet: { indent: 18 }, breakLine: i < items.length - 1, paraSpaceAfter: 10 },
    })),
    { x, y, w, h, fontFace: FONT, fontSize: size, color, valign: "top", margin: 0 },
  );
}
function numCircle(s, n, x, y, d = 0.55, fill = RED) {
  s.addShape(R.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill } });
  txt(s, String(n), {
    x,
    y,
    w: d,
    h: d,
    fontSize: d * 30,
    fontFace: BOLD,
    color: WHITE,
    align: "center",
    valign: "middle",
  });
}
function arrow(s, x, y, w, color = "D1D5DB") {
  s.addShape(R.RIGHT_ARROW, { x, y, w, h: 0.32, fill: { color }, line: { color } });
}

const L = {};

L.title = (s) => {
  s.background = { color: RED };
  s.addShape(R.RECTANGLE, {
    x: 7.2,
    y: 0,
    w: 6.13,
    h: 7.5,
    fill: { color: "7F1D1D" },
    line: { color: "7F1D1D" },
  });
  txt(s, "CEN317 ENGINEERING DESIGN · TEAM 49", {
    x: 0.7,
    y: 1.0,
    w: 6.3,
    h: 0.35,
    fontSize: 13,
    bold: true,
    color: "FECACA",
    charSpacing: 3,
  });
  txt(s, "Blood Donation Matching System", {
    x: 0.7,
    y: 1.55,
    w: 6.3,
    h: 2.2,
    fontSize: 44,
    fontFace: BOLD,
    color: WHITE,
    valign: "top",
  });
  txt(
    s,
    "Matching emergency blood requests with compatible donors nearby, and notifying them automatically",
    { x: 0.7, y: 3.85, w: 6.0, h: 1.0, fontSize: 17, color: "FEE2E2", valign: "top" },
  );
  txt(
    s,
    [
      { text: "Ömer Yürekli · Eda Nur Başbayan", options: { breakLine: true } },
      { text: "Barış Ay · Deniz Sevdi", options: { breakLine: true } },
      {
        text: "Çukurova University · Computer Engineering · December 2026",
        options: { fontSize: 12, color: "FECACA" },
      },
    ],
    {
      x: 0.7,
      y: 5.4,
      w: 6.3,
      h: 1.3,
      fontSize: 16,
      color: WHITE,
      valign: "top",
      paraSpaceAfter: 4,
    },
  );
  pic(s, IMG + "home.png", 7.65, 1.2, 5.25, 5.1);
};

L.problem = (s, sl) => {
  frame(s, sl, "The problem");
  box(s, 0.6, 1.75, 5.4, 4.7, PINK, { r: 0.15 });
  txt(s, "A real situation", {
    x: 0.95,
    y: 2.0,
    w: 4.8,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: RED,
  });
  txt(s, "A patient at Balcalı Hospital needs 2 units of A Rh+ blood now.", {
    x: 0.95,
    y: 2.45,
    w: 4.8,
    h: 1.4,
    fontSize: 24,
    fontFace: BOLD,
    color: INK,
    valign: "top",
  });
  txt(s, "Today the family searches with phone calls, WhatsApp groups and social media posts.", {
    x: 0.95,
    y: 4.1,
    w: 4.8,
    h: 1.2,
    fontSize: 17,
    color: SUB,
    valign: "top",
  });
  const items = [
    ["Wrong blood type", "Messages reach people who cannot give to this patient."],
    ["Too far away", "Distance and travel time are not considered."],
    [
      "Nobody is told",
      "About 60% of 169 blood donation apps do not alert users to requests (Ouhbi et al., 2015).",
    ],
  ];
  items.forEach(([h, t], i) => {
    const y = 1.75 + i * 1.6;
    box(s, 6.4, y, 6.33, 1.4, WHITE, { line: LINE, shadow: true });
    s.addShape(R.RECTANGLE, {
      x: 6.4,
      y: y + 0.2,
      w: 0.08,
      h: 1.0,
      fill: { color: RED },
      line: { color: RED },
    });
    txt(s, h, { x: 6.75, y: y + 0.2, w: 5.8, h: 0.4, fontSize: 19, fontFace: BOLD });
    txt(s, t, { x: 6.75, y: y + 0.62, w: 5.8, h: 0.7, fontSize: 14, color: SUB, valign: "top" });
  });
};

L.solution = (s, sl) => {
  frame(s, sl, "Our solution");
  const steps = [
    ["Request", "A requester enters blood type, units, urgency and the hospital"],
    ["Match", "The system finds compatible, eligible donors nearby and ranks them"],
    ["Notify", "The best donors get an e-mail and answer with one click"],
    ["Connect", "The requester sees who is coming, with phone and route"],
  ];
  steps.forEach(([h, t], i) => {
    const x = 0.6 + i * 3.1;
    box(s, x, 1.9, 2.75, 3.6, i === 1 ? PINK : "F9FAFB", { line: i === 1 ? "FCA5A5" : LINE });
    numCircle(s, i + 1, x + 0.3, 2.2, 0.7);
    txt(s, h, { x: x + 0.3, y: 3.1, w: 2.2, h: 0.5, fontSize: 24, fontFace: BOLD });
    txt(s, t, { x: x + 0.3, y: 3.7, w: 2.2, h: 1.6, fontSize: 15, color: SUB, valign: "top" });
    if (i < 3) arrow(s, x + 2.8, 3.55, 0.27, "FCA5A5");
  });
  box(s, 0.6, 5.85, 12.13, 0.7, "F9FAFB", { line: LINE });
  txt(
    s,
    [
      { text: "Three roles:  ", options: { bold: true, color: RED } },
      { text: "Donor  ·  Requester (hospital staff or relative)  ·  Admin" },
    ],
    { x: 0.9, y: 5.85, w: 11.6, h: 0.7, fontSize: 17, valign: "middle" },
  );
};

L.requirements = (s, sl) => {
  frame(s, sl, "Project requirements");
  const req = [
    [
      "1",
      "Distance calculation using a map API",
      "Haversine filter + real road distance and driving time from OSRM, on OpenStreetMap",
      "eda",
    ],
    [
      "2",
      "Automatic matching with the blood type compatibility matrix",
      "Matrix + eligibility rules + growing search radius + weighted score",
      "eda",
    ],
    [
      "3",
      "A notification mechanism",
      "Automatic e-mail, one-click answer, e-mails to the requester",
      "baris",
    ],
  ];
  req.forEach(([n, h, t, who], i) => {
    const x = 0.6 + i * 4.1;
    box(s, x, 1.8, 3.85, 4.2, WHITE, { line: LINE, shadow: true });
    numCircle(s, n, x + 0.3, 2.1, 0.6);
    txt(s, h, { x: x + 0.3, y: 2.9, w: 3.3, h: 1.1, fontSize: 19, fontFace: BOLD, valign: "top" });
    s.addShape(R.LINE, { x: x + 0.3, y: 4.1, w: 3.25, h: 0, line: { color: LINE, width: 1 } });
    txt(s, t, { x: x + 0.3, y: 4.25, w: 3.3, h: 1.0, fontSize: 14, color: SUB, valign: "top" });
    txt(
      s,
      [
        { text: "✓ Done", options: { color: GREEN, bold: true } },
        { text: "   presented by " + P[who].short, options: { color: SUB } },
      ],
      { x: x + 0.3, y: 5.4, w: 3.3, h: 0.35, fontSize: 13 },
    );
  });
  txt(s, "+ Interface and live demo: Deniz", {
    x: 0.6,
    y: 6.25,
    w: 12.1,
    h: 0.4,
    fontSize: 15,
    color: SUB,
    italic: true,
  });
};

L.team = (s, sl) => {
  frame(s, sl, "The team");
  const t = [
    [
      "omer",
      "Backend and coordination",
      "Server, REST API and database; login and roles, admin panel, Docker, deployment; reviews, Git, final report",
    ],
    [
      "eda",
      "Matching and maps",
      "Compatibility, eligibility, score, OSRM, road route, distance experiment, request rules",
    ],
    [
      "baris",
      "Notifications",
      "E-mails, accept / decline, confirmation step, requester e-mails, donations, security limits",
    ],
    [
      "deniz",
      "User interface",
      "All pages, result map, donor dashboard, mobile layout, Turkish / English, new design",
    ],
  ];
  t.forEach(([k, h, d], i) => {
    const x = 0.6 + i * 3.1,
      c = P[k].color;
    box(s, x, 1.75, 2.85, 3.55, WHITE, { line: LINE, shadow: true });
    s.addShape(R.RECTANGLE, {
      x,
      y: 1.75,
      w: 2.85,
      h: 0.1,
      fill: { color: c },
      line: { color: c },
    });
    txt(s, P[k].name, { x: x + 0.25, y: 2.05, w: 2.4, h: 0.4, fontSize: 18, fontFace: BOLD });
    txt(s, h, { x: x + 0.25, y: 2.5, w: 2.4, h: 0.4, fontSize: 14, bold: true, color: c });
    txt(s, d, { x: x + 0.25, y: 3.0, w: 2.4, h: 2.2, fontSize: 13, color: SUB, valign: "top" });
  });
  const flow = [
    ["Oct – Nov", "Interim: one complete flow"],
    ["Nov – Dec", "Final: 31 GitHub issues"],
    ["Every change", "Own branch → pull request → review → merge"],
  ];
  flow.forEach(([a, b], i) => {
    const x = 0.6 + i * 4.1;
    box(s, x, 5.6, 3.85, 0.95, PINK);
    txt(
      s,
      [
        { text: a, options: { bold: true, color: RED, breakLine: true } },
        { text: b, options: { color: INK } },
      ],
      { x: x + 0.25, y: 5.6, w: 3.4, h: 0.95, fontSize: 14, valign: "middle" },
    );
    if (i < 2) arrow(s, x + 3.88, 5.92, 0.18, "FCA5A5");
  });
};

L.arch = (s, sl) => {
  frame(s, sl, "Architecture");
  pic(s, FIG + "sekiller/final/d_architecture.png", 0.6, 1.65, 8.0, 5.1, { align: "left" });
  const tech = [
    ["Frontend", "React 19 · TypeScript · Tailwind · Leaflet"],
    ["Backend", "Node.js 24 · Express 5 · REST API · JWT"],
    ["Database", "PostgreSQL 16 · Prisma"],
    ["External", "OSRM (road distance) · SMTP (e-mail) · OpenStreetMap"],
    ["Run", "One command: docker compose up"],
  ];
  tech.forEach(([a, b], i) => {
    const y = 1.7 + i * 1.0;
    txt(s, a.toUpperCase(), {
      x: 9.0,
      y,
      w: 3.7,
      h: 0.3,
      fontSize: 11,
      bold: true,
      color: RED,
      charSpacing: 2,
    });
    txt(s, b, { x: 9.0, y: y + 0.3, w: 3.7, h: 0.6, fontSize: 14, valign: "top" });
  });
};

L.divider = (s, sl) => {
  const p = P[sl.who];
  s.background = { color: RED };
  txt(s, sl.num, { x: 0.7, y: 0.8, w: 4, h: 2.2, fontSize: 130, fontFace: BOLD, color: "B91C1C" });
  txt(s, sl.title, { x: 0.7, y: 3.0, w: 11.5, h: 1.1, fontSize: 46, fontFace: BOLD, color: WHITE });
  txt(s, sl.sub, { x: 0.7, y: 4.15, w: 11.5, h: 0.6, fontSize: 20, color: "FECACA" });
  s.addShape(R.LINE, { x: 0.7, y: 5.3, w: 1.2, h: 0, line: { color: WHITE, width: 2 } });
  txt(s, p.name, { x: 0.7, y: 5.5, w: 8, h: 0.5, fontSize: 22, color: WHITE });
};

const GROUPS = ["O_NEG", "O_POS", "A_NEG", "A_POS", "B_NEG", "B_POS", "AB_NEG", "AB_POS"];
const LBL = {
  O_NEG: "0−",
  O_POS: "0+",
  A_NEG: "A−",
  A_POS: "A+",
  B_NEG: "B−",
  B_POS: "B+",
  AB_NEG: "AB−",
  AB_POS: "AB+",
};
const OK = {
  O_NEG: ["O_NEG"],
  O_POS: ["O_NEG", "O_POS"],
  A_NEG: ["O_NEG", "A_NEG"],
  A_POS: ["O_NEG", "O_POS", "A_NEG", "A_POS"],
  B_NEG: ["O_NEG", "B_NEG"],
  B_POS: ["O_NEG", "O_POS", "B_NEG", "B_POS"],
  AB_NEG: ["O_NEG", "A_NEG", "B_NEG", "AB_NEG"],
  AB_POS: GROUPS,
};
L.matrix = (s, sl) => {
  frame(s, sl);
  const head = [
    {
      text: "Patient ↓  Donor →",
      options: { bold: true, color: SUB, fontSize: 11, fill: { color: WHITE } },
    },
    ...GROUPS.map((g) => ({
      text: LBL[g],
      options: { bold: true, color: WHITE, fill: { color: RED } },
    })),
  ];
  const rows = GROUPS.map((r) => {
    const hl = r === "A_POS";
    return [
      { text: LBL[r], options: { bold: true, color: WHITE, fill: { color: hl ? DARK : RED } } },
      ...GROUPS.map((c) => {
        const ok = OK[r].includes(c);
        return {
          text: ok ? "✓" : "",
          options: {
            bold: true,
            color: ok ? (hl ? WHITE : RED) : INK,
            fill: { color: ok ? (hl ? RED : "FEE2E2") : hl ? "FFF1F2" : WHITE },
          },
        };
      }),
    ];
  });
  s.addTable([head, ...rows], {
    x: 0.6,
    y: 1.7,
    w: 7.4,
    colW: [1.6, ...Array(8).fill(0.725)],
    rowH: 0.52,
    fontFace: FONT,
    fontSize: 16,
    align: "center",
    valign: "middle",
    border: { type: "solid", color: WHITE, pt: 2 },
  });
  const notes = [
    ["A Rh+ patient", "can receive from 0−, 0+, A− and A+"],
    ["0 Rh−", "can give to every patient"],
    ["AB Rh+", "can receive from every group"],
  ];
  notes.forEach(([a, b], i) => {
    const y = 1.75 + i * 1.45;
    box(s, 8.5, y, 4.23, 1.2, i === 0 ? PINK : "F9FAFB", { line: i === 0 ? "FCA5A5" : LINE });
    txt(
      s,
      [
        { text: a, options: { fontFace: BOLD, fontSize: 19, breakLine: true } },
        { text: b, options: { color: SUB, fontSize: 15 } },
      ],
      { x: 8.8, y, w: 3.8, h: 1.2, valign: "middle" },
    );
  });
  txt(s, "Red-cell compatibility (ABO / Rh), fixed in the code", {
    x: 8.5,
    y: 6.25,
    w: 4.23,
    h: 0.35,
    fontSize: 12,
    color: SUB,
    italic: true,
  });
};

L.radius = (s, sl) => {
  frame(s, sl);
  const rules = [
    ["Available", "the donor switched availability on"],
    ["Age 18–65", "checked from the birth date"],
    ["Rest time", "≥ 90 days (men) / ≥ 120 days (women) since the last donation"],
    ["Haversine", "straight-line distance to the hospital"],
  ];
  rules.forEach(([a, b], i) => {
    const y = 1.8 + i * 1.15;
    s.addShape(R.OVAL, {
      x: 0.6,
      y: y + 0.08,
      w: 0.42,
      h: 0.42,
      fill: { color: i === 3 ? RED : GREEN },
      line: { color: i === 3 ? RED : GREEN },
    });
    txt(s, i === 3 ? "d" : "✓", {
      x: 0.6,
      y: y + 0.08,
      w: 0.42,
      h: 0.42,
      fontSize: 15,
      bold: true,
      color: WHITE,
      align: "center",
      valign: "middle",
    });
    txt(
      s,
      [
        { text: a, options: { fontFace: BOLD, fontSize: 19, breakLine: true } },
        { text: b, options: { color: SUB, fontSize: 14 } },
      ],
      { x: 1.2, y, w: 5.0, h: 1.0, valign: "top" },
    );
  });
  // yarıçap halkaları
  const cx = 9.55,
    cy = 4.05,
    rings = [
      [50, 2.6, "FFF1F2"],
      [25, 1.95, "FFE4E6"],
      [10, 1.3, "FECDD3"],
      [5, 0.7, "FDA4AF"],
    ];
  rings.forEach(([km, r, c]) => {
    s.addShape(R.OVAL, {
      x: cx - r,
      y: cy - r,
      w: 2 * r,
      h: 2 * r,
      fill: { color: c },
      line: { color: "FB7185", width: 1, dashType: "dash" },
    });
    txt(s, `${km} km`, {
      x: cx - 0.6,
      y: cy - r + 0.05,
      w: 1.2,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: DARK,
      align: "center",
    });
  });
  s.addShape(R.OVAL, {
    x: cx - 0.16,
    y: cy - 0.16,
    w: 0.32,
    h: 0.32,
    fill: { color: RED },
    line: { color: WHITE, width: 2 },
  });
  txt(s, "Hospital", {
    x: cx - 0.7,
    y: cy + 0.2,
    w: 1.4,
    h: 0.3,
    fontSize: 11,
    bold: true,
    color: DARK,
    align: "center",
  });
  box(s, 6.9, 6.25, 5.83, 0.5, RED);
  txt(s, "Grow the circle until K = 3 × units donors are found", {
    x: 6.9,
    y: 6.25,
    w: 5.83,
    h: 0.5,
    fontSize: 14,
    bold: true,
    color: WHITE,
    align: "center",
    valign: "middle",
  });
};

L.score = (s, sl) => {
  frame(s, sl);
  txt(s, "score  =  0.60 · distance  +  0.25 · same group  +  0.15 · response rate", {
    x: 0.6,
    y: 1.65,
    w: 12.1,
    h: 0.55,
    fontSize: 20,
    fontFace: "Consolas",
    color: DARK,
  });
  const bars = [
    ["Distance", 60, "closer donors arrive faster"],
    ["Same blood group", 25, "keeps rare 0 Rh− for patients who need it"],
    ["Response rate", 15, "donors who answered before (new donor: 0.5)"],
  ];
  bars.forEach(([a, v, d], i) => {
    const y = 2.5 + i * 0.95;
    txt(s, a, { x: 0.6, y, w: 2.6, h: 0.6, fontSize: 17, fontFace: BOLD, valign: "middle" });
    box(s, 3.2, y + 0.08, 6.0, 0.45, "F3F4F6", { r: 0.08 });
    box(s, 3.2, y + 0.08, (6.0 * v) / 60, 0.45, [RED, "DC2626", "F87171"][i], { r: 0.08 });
    txt(s, `${v}%`, {
      x: 3.3,
      y: y + 0.08,
      w: 1,
      h: 0.45,
      fontSize: 14,
      bold: true,
      color: WHITE,
      valign: "middle",
    });
    txt(s, d, { x: 9.4, y, w: 3.33, h: 0.6, fontSize: 13, color: SUB, valign: "middle" });
  });
  box(s, 0.6, 5.5, 12.13, 1.1, PINK, { line: "FCA5A5" });
  txt(
    s,
    [
      { text: "Road distance: ", options: { bold: true, color: RED } },
      {
        text: "for the 5 best donors, one OSRM table request returns the road distance and driving time; the score is recomputed. No answer in 3 s → Haversine is used.",
      },
    ],
    { x: 0.9, y: 5.5, w: 11.6, h: 1.1, fontSize: 16, valign: "middle" },
  );
};

L.example = (s, sl) => {
  frame(s, sl, "Matching · example run");
  const chips = [
    ["K = 6", "2 units × 3"],
    ["5 km", "only 3 donors"],
    ["10 km", "8 donors found"],
    ["6 e-mails", "sent automatically"],
  ];
  chips.forEach(([a, b], i) => {
    const x = 0.6 + i * 3.08;
    box(s, x, 1.65, 2.85, 0.95, i === 2 ? RED : PINK);
    txt(
      s,
      [
        {
          text: a,
          options: { fontFace: BOLD, fontSize: 22, color: i === 2 ? WHITE : RED, breakLine: true },
        },
        { text: b, options: { fontSize: 13, color: i === 2 ? "FEE2E2" : SUB } },
      ],
      { x: x + 0.2, y: 1.65, w: 2.5, h: 0.95, valign: "middle" },
    );
  });
  const rows = [
    ["Rank", "Blood type", "Straight line", "Road", "Drive", "Score", "Answer"],
    ["1", "A Rh+", "1.33 km", "4.49 km", "8 min", "0.656", "accepted"],
    ["2", "0 Rh−", "1.02 km", "1.69 km", "3 min", "0.574", "notified"],
    ["3", "A Rh+", "4.86 km", "6.84 km", "11 min", "0.515", "declined"],
    ["4", "0 Rh+", "5.19 km", "6.69 km", "10 min", "0.274", "notified"],
    ["5", "A Rh−", "6.06 km", "11.84 km", "14 min", "0.075", "notified"],
  ];
  const tb = rows.map((r, i) =>
    r.map((c) => ({
      text: c,
      options: {
        bold: i === 0 || i <= 2,
        color: i === 0 ? SUB : INK,
        fill: { color: i === 0 ? WHITE : i <= 2 ? "FFF1F2" : WHITE },
      },
    })),
  );
  s.addTable(tb, {
    x: 0.6,
    y: 2.9,
    w: 8.4,
    colW: [0.8, 1.4, 1.4, 1.2, 1.0, 1.0, 1.6],
    rowH: 0.48,
    fontFace: FONT,
    fontSize: 15,
    align: "center",
    valign: "middle",
    border: { type: "solid", color: LINE, pt: 1 },
  });
  box(s, 9.3, 2.9, 3.43, 2.9, WHITE, { line: "FCA5A5", shadow: true });
  txt(
    s,
    [
      {
        text: "1.33 km  before  1.02 km",
        options: { fontFace: BOLD, fontSize: 18, color: RED, breakLine: true },
      },
      {
        text: "The A Rh+ donor matches the patient's group exactly, so the universal 0 Rh− donor is kept for others.",
        options: { fontSize: 14, color: INK },
      },
    ],
    { x: 9.55, y: 3.05, w: 3.0, h: 2.6, valign: "top", paraSpaceAfter: 8 },
  );
  txt(s, "Synthetic donors around Adana; ranks 1–5 use OSRM road distance.", {
    x: 0.6,
    y: 6.0,
    w: 8.4,
    h: 0.3,
    fontSize: 12,
    color: SUB,
    italic: true,
  });
};

L.experiment = (s, sl) => {
  frame(s, sl, "Matching · distance experiment");
  const big = [
    ["1.57×", "road vs straight line (mean); max 4.48×"],
    ["8 / 8", "hospitals: order of 5 nearest donors changed"],
    ["2 / 8", "hospitals: the nearest donor changed"],
    ["140 ms", "mean OSRM answer, 0 errors"],
  ];
  big.forEach(([a, b], i) => {
    const y = 1.7 + i * 1.22;
    txt(s, a, {
      x: 0.6,
      y,
      w: 2.5,
      h: 0.75,
      fontSize: 36,
      fontFace: BOLD,
      color: RED,
      valign: "middle",
    });
    txt(s, b, { x: 3.15, y, w: 3.0, h: 0.75, fontSize: 14, color: INK, valign: "middle" });
  });
  txt(s, "8 hospitals × 20 donor locations in Adana = 160 pairs", {
    x: 0.6,
    y: 6.6 - 0.25,
    w: 5.6,
    h: 0.3,
    fontSize: 12,
    color: SUB,
    italic: true,
  });
  pic(s, FIG + "final/mesafe-deneyi-sacilim.png", 6.5, 1.65, 6.23, 5.0);
};

L.states = (s, sl) => {
  frame(s, sl);
  pic(s, FIG + "sekiller/final/d_states.png", 0.6, 1.7, 12.13, 3.9);
  const notes = [
    ["E-mail to the best K donors", "sent in parallel right after matching"],
    ["Every attempt is logged", "sent or failed, in the notifications table"],
    ["Request never fails", "an e-mail error does not stop the request"],
  ];
  notes.forEach(([a, b], i) => {
    const x = 0.6 + i * 4.1;
    txt(
      s,
      [
        { text: a, options: { fontFace: BOLD, fontSize: 16, breakLine: true } },
        { text: b, options: { fontSize: 13, color: SUB } },
      ],
      { x, y: 5.85, w: 3.9, h: 0.8, valign: "top" },
    );
  });
};

L.oneclick = (s, sl) => {
  frame(s, sl);
  const items = [
    [FIG + "sekiller/final/c_email.png", "1  E-mail with two buttons"],
    [FIG + "sekiller/final/c_respond_confirm.png", "2  Confirmation page"],
    [FIG + "sekiller/final/c_respond.png", "3  Answer saved"],
  ];
  const xs = [0.6, 4.75, 8.9];
  items.forEach(([p, c], i) => {
    pic(s, p, xs[i], 1.75, 3.8, 3.9);
    caption(s, c, xs[i], 5.75, 3.8);
    if (i < 2) arrow(s, xs[i] + 3.85, 3.55, 0.25, "FCA5A5");
  });
  box(s, 0.6, 6.15, 12.13, 0.55, PINK);
  txt(
    s,
    "Signed link for one match only  ·  cannot be used to log in  ·  saved only after the donor confirms",
    {
      x: 0.6,
      y: 6.15,
      w: 12.13,
      h: 0.55,
      fontSize: 14,
      bold: true,
      color: DARK,
      align: "center",
      valign: "middle",
    },
  );
};

L.privacy = (s, sl) => {
  frame(s, sl);
  const rows = [
    ["", "Before accepting", "After accepting"],
    ["Location", "rounded, about 500 m", "exact, with road route"],
    ["Phone number", "hidden", "shown to the requester"],
    ["E-mail address", "never shown", "never shown"],
    ["Requester", "–", "gets an e-mail"],
  ];
  const tb = rows.map((r, i) =>
    r.map((c, j) => ({
      text: c,
      options: {
        bold: i === 0 || j === 0,
        color: i === 0 ? WHITE : INK,
        fill: {
          color:
            i === 0
              ? j === 2
                ? GREEN
                : j === 1
                  ? "6B7280"
                  : WHITE
              : j === 2
                ? "ECFDF5"
                : j === 1
                  ? "F9FAFB"
                  : WHITE,
        },
      },
    })),
  );
  s.addTable(tb, {
    x: 0.6,
    y: 1.75,
    w: 7.2,
    colW: [1.9, 2.65, 2.65],
    rowH: 0.62,
    fontFace: FONT,
    fontSize: 15,
    valign: "middle",
    border: { type: "solid", color: LINE, pt: 1 },
  });
  bulletList(
    s,
    [
      "Donors can also answer from their dashboard",
      "Donations = units needed → request fulfilled, summary e-mail",
      "48 hours without enough donors → request expires",
    ],
    0.6,
    5.1,
    7.2,
    1.6,
    15,
  );
  pic(s, FIG + "sekiller/final/c_email_requester.png", 8.2, 1.7, 4.53, 4.7);
  caption(s, "E-mail to the requester after acceptance", 8.2, 6.45, 4.53);
};

L.forms = (s, sl) => {
  frame(s, sl);
  pic(s, IMG + "reg.png", 0.6, 1.7, 4.3, 4.75);
  caption(s, "Donor registration", 0.6, 6.5, 4.3);
  pic(s, IMG + "create.png", 5.15, 1.7, 4.3, 4.75);
  caption(s, "New request: one screen", 5.15, 6.5, 4.3);
  bulletList(
    s,
    [
      "Register as donor or requester",
      "Location from the map, presets or the browser",
      "Each role sees only its own pages",
      "Phone number checked and stored as +90…",
    ],
    9.75,
    1.8,
    3.0,
    4.6,
    15,
  );
};

L.map = (s, sl) => {
  frame(s, sl);
  pic(s, FIG + "sekiller/final/c_detail_map.png", 0.6, 1.7, 7.7, 4.0, { valign: "top" });
  pic(s, IMG + "list.png", 8.6, 1.7, 4.13, 4.0, { valign: "top" });
  const chips = [
    ["E11D48", "Red: hospital"],
    ["2563EB", "Numbered: ranked donors"],
    ["16A34A", "Green: accepted + route"],
    ["FB7185", "Circle: search radius"],
  ];
  chips.forEach(([c, t], i) => {
    const x = 0.6 + i * 3.08;
    s.addShape(R.OVAL, { x, y: 6.0, w: 0.24, h: 0.24, fill: { color: c }, line: { color: c } });
    txt(s, t, { x: x + 0.35, y: 5.93, w: 2.7, h: 0.38, fontSize: 14 });
  });
  txt(s, "Status badges · refresh every 15 seconds", {
    x: 0.6,
    y: 6.4,
    w: 12,
    h: 0.3,
    fontSize: 12,
    color: SUB,
    italic: true,
  });
};

L.more = (s, sl) => {
  frame(s, sl);
  pic(s, IMG + "donor.png", 0.6, 1.7, 4.1, 4.7);
  caption(s, "Donor dashboard", 0.6, 6.45, 4.1);
  pic(s, FIG + "sekiller/final/c_detail_en.png", 4.95, 1.7, 5.1, 4.7);
  caption(s, "English interface", 4.95, 6.45, 5.1);
  pic(s, FIG + "sekiller/final/f_mobile_detail.png", 10.3, 1.7, 2.43, 4.7);
  caption(s, "Mobile", 10.3, 6.45, 2.43);
};

L.demo = (s, sl) => {
  frame(s, sl, "Live demo");
  const steps = [
    ["deniz", "Create a request", "A Rh+, 2 units, critical, Balcalı Hospital"],
    ["deniz", "See the result", "circle, ranked donors, distances"],
    ["baris", "Donor accepts", "dashboard → I can donate → confirm"],
    ["deniz", "Donor turns green", "road route and phone number appear"],
  ];
  steps.forEach(([w, a, b], i) => {
    const y = 1.75 + i * 1.12;
    numCircle(s, i + 1, 0.6, y + 0.1, 0.6, P[w].color);
    txt(
      s,
      [
        { text: a, options: { fontFace: BOLD, fontSize: 20, breakLine: true } },
        { text: `${b}  ·  ${P[w].short}`, options: { fontSize: 14, color: SUB } },
      ],
      { x: 1.45, y, w: 6.5, h: 0.95, valign: "middle" },
    );
  });
  box(s, 8.4, 1.75, 4.33, 4.4, PINK, { line: "FCA5A5" });
  txt(
    s,
    [
      {
        text: "Two browsers",
        options: { fontFace: BOLD, fontSize: 17, color: RED, breakLine: true },
      },
      { text: "Deniz: requester", options: { breakLine: true } },
      { text: "Barış: first donor", options: { breakLine: true } },
      { text: " ", options: { breakLine: true } },
      { text: "Backup", options: { fontFace: BOLD, fontSize: 17, color: RED, breakLine: true } },
      { text: "Screenshots on slides 19–21", options: {} },
    ],
    { x: 8.7, y: 1.95, w: 3.8, h: 4.0, fontSize: 15, valign: "top", paraSpaceAfter: 4 },
  );
};

L.admin = (s, sl) => {
  frame(s, sl, "Admin and deployment");
  pic(s, FIG + "sekiller/final/c_admin.png", 0.6, 1.7, 7.4, 4.9, { align: "left" });
  bulletList(
    s,
    [
      "Summary: donors, open requests, acceptance and e-mail delivery rates",
      "Users and requests with paging and filters",
      "Delete fake or abusive requests",
    ],
    8.35,
    1.75,
    4.4,
    2.4,
    14,
  );
  box(s, 8.35, 4.25, 4.38, 0.75, "111827", { r: 0.08 });
  txt(s, "docker compose up", {
    x: 8.55,
    y: 4.25,
    w: 4.0,
    h: 0.75,
    fontSize: 18,
    fontFace: "Consolas",
    color: "86EFAC",
    valign: "middle",
  });
  box(s, 8.35, 5.2, 4.38, 1.4, PINK, { line: "FCA5A5" });
  txt(
    s,
    [
      { text: "Online version (Render)", options: { bold: true, color: RED, breakLine: true } },
      { text: URL_TEXT, options: { color: DEPLOY_URL ? INK : SUB, italic: !DEPLOY_URL } },
    ],
    { x: 8.55, y: 5.2, w: 4.0, h: 1.4, fontSize: 15, valign: "middle" },
  );
};

L.results = (s, sl) => {
  frame(s, sl, "Results");
  [
    "Distance with a map API",
    "Automatic matching with the compatibility matrix",
    "Notification mechanism",
  ].forEach((t, i) => {
    const y = 1.8 + i * 1.1;
    s.addShape(R.OVAL, {
      x: 0.6,
      y,
      w: 0.6,
      h: 0.6,
      fill: { color: GREEN },
      line: { color: GREEN },
    });
    txt(s, "✓", {
      x: 0.6,
      y,
      w: 0.6,
      h: 0.6,
      fontSize: 22,
      bold: true,
      color: WHITE,
      align: "center",
      valign: "middle",
    });
    txt(s, t, { x: 1.4, y, w: 5.0, h: 0.6, fontSize: 19, fontFace: BOLD, valign: "middle" });
  });
  txt(s, "All three mandatory requirements are met.", {
    x: 0.6,
    y: 5.25,
    w: 5.8,
    h: 0.4,
    fontSize: 15,
    color: SUB,
    italic: true,
  });
  const nums = [
    ["485", "automated tests, all pass"],
    ["41", "test files: shared, backend, frontend"],
    ["0", "type check and lint errors"],
    ["3", "roles · 2 languages · 1 command to run"],
  ];
  nums.forEach(([a, b], i) => {
    const x = 6.9 + (i % 2) * 2.95,
      y = 1.75 + Math.floor(i / 2) * 2.25;
    box(s, x, y, 2.8, 2.05, i === 0 ? RED : PINK);
    txt(s, a, {
      x: x + 0.2,
      y: y + 0.2,
      w: 2.4,
      h: 0.95,
      fontSize: 44,
      fontFace: BOLD,
      color: i === 0 ? WHITE : RED,
    });
    txt(s, b, {
      x: x + 0.2,
      y: y + 1.15,
      w: 2.4,
      h: 0.8,
      fontSize: 13,
      color: i === 0 ? "FEE2E2" : INK,
      valign: "top",
    });
  });
};

L.future = (s, sl) => {
  frame(s, sl, "Limitations and future work");
  const cols = [
    [
      "Limitations",
      "6B7280",
      [
        "Free hosting closes e-mail ports → e-mails written to a log",
        "Public OSRM demo server, not for heavy use",
        "Donors are notified in a single wave",
        "Tested with synthetic donors",
      ],
    ],
    [
      "Next steps",
      GREEN,
      [
        "Multi-wave notification: next donors after 15 / 30 / 60 min",
        "Live updates with WebSocket (Socket.IO)",
        "SMS or push notifications",
        "Address search and blood bank stock data",
      ],
    ],
  ];
  cols.forEach(([h, c, items], i) => {
    const x = 0.6 + i * 6.2;
    box(s, x, 1.75, 5.93, 4.85, i ? "ECFDF5" : "F9FAFB", { line: i ? "A7F3D0" : LINE });
    txt(s, h, { x: x + 0.35, y: 1.95, w: 5.3, h: 0.5, fontSize: 22, fontFace: BOLD, color: c });
    bulletList(s, items, x + 0.35, 2.7, 5.3, 3.8, 17);
  });
};

L.thanks = (s) => {
  s.background = { color: RED };
  txt(s, "Thank you", {
    x: 0.7,
    y: 2.1,
    w: 12,
    h: 1.4,
    fontSize: 64,
    fontFace: BOLD,
    color: WHITE,
  });
  txt(s, "Questions?", { x: 0.7, y: 3.5, w: 12, h: 0.8, fontSize: 30, color: "FECACA" });
  txt(s, "Team 49 · Ömer Yürekli · Eda Nur Başbayan · Barış Ay · Deniz Sevdi", {
    x: 0.7,
    y: 5.6,
    w: 12,
    h: 0.4,
    fontSize: 16,
    color: WHITE,
  });
  txt(s, "Blood Donation Matching System · CEN317 Engineering Design", {
    x: 0.7,
    y: 6.0,
    w: 12,
    h: 0.4,
    fontSize: 13,
    color: "FECACA",
  });
};

for (const sl of slides) {
  const s = pres.addSlide();
  if (sl.en) s.addNotes(`${P[sl.who].name} · ${sl.time}\n\n${sl.en}\n\n---\n${sl.tr}`);
  (sl.divider ? L.divider : L[sl.id])(s, sl);
}
pres.writeFile({ fileName: OUT }).then(() => console.log("ok", slides.length, "slides"));
