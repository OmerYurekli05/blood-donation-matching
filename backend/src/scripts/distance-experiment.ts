import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { SEED_DONORS } from "../../prisma/seed-data.ts";
import { calculateDistance } from "../services/matching/haversine.ts";
import { getRoadDistances, OSRM_TIMEOUT_MS } from "../services/matching/osrm.ts";

const HOSPITALS: { name: string; latitude: number; longitude: number; osm: string }[] = [
  {
    name: "Ç.Ü. Balcalı Hastanesi",
    latitude: 37.0557891,
    longitude: 35.3628016,
    osm: "way/401149826",
  },
  {
    name: "Adana Şehir Hastanesi",
    latitude: 37.0279231,
    longitude: 35.3499948,
    osm: "way/330200468",
  },
  {
    name: "Seyhan Devlet Hastanesi",
    latitude: 37.0198754,
    longitude: 35.3186996,
    osm: "way/199748600",
  },
  {
    name: "Adana 5 Ocak Devlet Hastanesi",
    latitude: 36.9959422,
    longitude: 35.2383206,
    osm: "way/1530534703",
  },
  {
    name: "Yüreğir Devlet Hastanesi",
    latitude: 37.0106959,
    longitude: 35.3538495,
    osm: "way/401152646",
  },
  {
    name: "Özel Ortadoğu Hastanesi",
    latitude: 37.0140333,
    longitude: 35.3255591,
    osm: "way/368930430",
  },
  {
    name: "Dr. Ekrem Tok Ruh Sağlığı ve Hastalıkları Hastanesi",
    latitude: 37.0519919,
    longitude: 35.2622758,
    osm: "way/368894042",
  },
  { name: "Başkent Hastanesi", latitude: 37.0436799, longitude: 35.2562455, osm: "way/931548486" },
];

const REQUEST_INTERVAL_MS = 1_100;
const TOP_COUNT = 5;
const baseUrl = process.env.OSRM_URL ?? "https://router.project-osrm.org";
const outputDir = new URL("../../../docs/mesafe-deneyi/", import.meta.url);
const csv = [
  "hospital,osm_object,donor_id,haversine_km,road_km,road_to_haversine,osrm_elapsed_ms,osrm_status",
];
const ratios: number[] = [];
const successfulTimes: number[] = [];
const hospitalRows: string[] = [];
let failed = 0;
let timedOut = 0;
let partial = 0;
let missingPairs = 0;
let comparable = 0;
let changedOrder = 0;
let changedFirst = 0;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const format = (value: number | undefined, decimals = 2) =>
  value === undefined || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("tr-TR", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
const csvString = (value: string) => `"${value.replaceAll('"', '""')}"`;

for (const [hospitalIndex, hospital] of HOSPITALS.entries()) {
  if (hospitalIndex > 0) {
    await wait(REQUEST_INTERVAL_MS);
  }
  let signal: AbortSignal | null | undefined;
  const started = performance.now();
  const roads = await getRoadDistances(hospital, SEED_DONORS, {
    baseUrl,
    timeoutMs: OSRM_TIMEOUT_MS,
    fetchFn: (input, init) => {
      signal = init?.signal;
      return fetch(input, init);
    },
  });
  const elapsed = performance.now() - started;
  const covered = roads.filter((road) => road !== null).length;
  const status = signal?.aborted
    ? "timeout"
    : covered === 0
      ? "error"
      : covered < SEED_DONORS.length
        ? "partial"
        : "ok";
  if (status === "timeout") timedOut++;
  if (status === "error") failed++;
  if (status === "partial") partial++;
  if (status === "ok" || status === "partial") successfulTimes.push(elapsed);
  missingPairs += SEED_DONORS.length - covered;

  const pairs = SEED_DONORS.map((donor, index) => {
    const donorId = `D${String(index + 1).padStart(2, "0")}`;
    const haversineKm = calculateDistance(hospital, donor, { decimals: 6 });
    const roadKm = roads[index]?.distanceKm ?? null;
    const ratio = roadKm !== null && haversineKm > 0 ? roadKm / haversineKm : null;
    if (ratio !== null) ratios.push(ratio);
    csv.push(
      [
        csvString(hospital.name),
        hospital.osm,
        donorId,
        haversineKm.toFixed(6),
        roadKm?.toFixed(2) ?? "",
        ratio?.toFixed(6) ?? "",
        elapsed.toFixed(2),
        status,
      ].join(","),
    );
    return { donorId, haversineKm, roadKm };
  });

  let orderChanged = "—";
  let firstChanged = "—";
  if (status === "ok") {
    comparable++;
    const air = [...pairs].sort((a, b) => a.haversineKm - b.haversineKm).slice(0, TOP_COUNT);
    const road = pairs
      .sort((a, b) => (a.roadKm ?? Infinity) - (b.roadKm ?? Infinity))
      .slice(0, TOP_COUNT);
    const differentOrder = air.some((pair, index) => pair.donorId !== road[index].donorId);
    const differentFirst = air[0].donorId !== road[0].donorId;
    changedOrder += Number(differentOrder);
    changedFirst += Number(differentFirst);
    orderChanged = differentOrder ? "Evet" : "Hayır";
    firstChanged = differentFirst ? "Evet" : "Hayır";
  }
  hospitalRows.push(
    `| [${hospital.name}](https://www.openstreetmap.org/${hospital.osm}) | ${hospital.latitude.toFixed(6)}, ${hospital.longitude.toFixed(6)} | ${covered}/${SEED_DONORS.length} | ${format(elapsed, 0)} | ${orderChanged} | ${firstChanged} |`,
  );
  console.log(
    `${hospital.name}: ${status}, ${covered}/${SEED_DONORS.length} çift, ${elapsed.toFixed(0)} ms`,
  );
}

ratios.sort((a, b) => a - b);
successfulTimes.sort((a, b) => a - b);
const mid = Math.floor(ratios.length / 2);
const median = ratios.length % 2 === 0 ? (ratios[mid - 1] + ratios[mid]) / 2 : ratios[mid];
const average = mean(ratios);
const percentDifference = (average - 1) * 100;
const p95 = successfulTimes[Math.ceil(successfulTimes.length * 0.95) - 1];
const comparison = comparable
  ? `Tam ölçülen ${comparable} hastanenin ${changedOrder} tanesinde ilk beşin sıralı listesi, ${changedFirst} tanesinde ilk bağışçı değişti.`
  : "İlk beş karşılaştırması için tam ölçülen hastane bulunamadı.";
const ratioComment = ratios.length
  ? `Ölçülebilen ${ratios.length} çiftte ortalama yol/kuş uçuşu oranı ${format(average)} idi (kuş uçuşuna göre ortalama %${format(Math.abs(percentDifference), 1)} ${percentDifference >= 0 ? "daha uzun" : "daha kısa"}).`
  : "Yol mesafesi alınamadığı için mesafe oranı raporlanamadı.";
const markdown = `# M9 · Haversine ve OSRM mesafe deneyi

Ölçüm zamanı (UTC) ${new Date().toISOString()}. OSRM sunucusu \`${new URL(baseUrl).hostname}\`.

${HOSPITALS.length} Adana hastanesi ve ${SEED_DONORS.length} sentetik seed bağışçı konumu kullanıldı. Hastane noktaları OpenStreetMap alanları için Nominatim'in döndürdüğü temsil noktalarıdır. © OpenStreetMap katkıcıları. Her hastaneden bütün bağışçılara bir OSRM Table isteği gönderildi. İstekler arasında en az 1100 ms beklendi ve zaman aşımı 3000 ms olarak ayarlandı. Bağışçılara uygunluk veya kan grubu filtresi uygulanmadı.

| Ölçüt | Değer |
| --- | ---: |
| Planlanan / yol mesafesi eksik çift | ${HOSPITALS.length * SEED_DONORS.length} / ${missingPairs} |
| Oranı hesaplanan çift | ${ratios.length} |
| Yol / kuş uçuşu oranı, ortalama | ${format(average, 3)} |
| Yol / kuş uçuşu oranı, medyan | ${format(median, 3)} |
| Yol / kuş uçuşu oranı, min / maks | ${format(ratios[0], 3)} / ${format(ratios.at(-1), 3)} |
| OSRM ortalama / p95 yanıt süresi (ms) | ${format(mean(successfulTimes), 0)} / ${format(p95, 0)} |
| Zaman aşımı / diğer hata / kısmi yanıt | ${timedOut} / ${failed} / ${partial} |
| İlk beş sırası değişen hastane | ${changedOrder} / ${comparable} |
| İlk bağışçısı değişen hastane | ${changedFirst} / ${comparable} |

| Hastane ve OSM kaynağı | Enlem, boylam | Yol mesafesi bulunan çift | OSRM (ms) | İlk beş değişti | İlk kişi değişti |
| --- | --- | ---: | ---: | --- | --- |
${hospitalRows.join("\n")}

${ratioComment} ${comparison} Yanıt süreleri, en az bir yol mesafesi dönen istekler için ölçüldü ve p95 en yakın sıra yöntemiyle hesaplandı. Sonuçlar bu hastaneler, sentetik bağışçı konumları ve ölçüm anındaki OSRM sunucusuyla sınırlıdır.

İlk beş karşılaştırmasına 20 yol mesafesi de dönen hastaneler alındı. Her iki yöntem de 20 adayın tamamından kendi ilk beşini seçti. Eşit mesafelerde seed sırası korundu.

[CSV ham verisinden](mesafe-deneyi.csv) oluşturulabilecek saçılım grafiğinde \`haversine_km\` sütunu X ekseninde, \`road_km\` sütunu Y ekseninde yer alır. Yol mesafesi eksik olan çiftler grafiğe dahil edilmez. \`y = x\` referans çizgisi iki mesafenin eşit olduğu noktaları gösterir.
`;

await mkdir(outputDir, { recursive: true });
await Promise.all([
  writeFile(new URL("mesafe-deneyi.csv", outputDir), `${csv.join("\n")}\n`, "utf8"),
  writeFile(new URL("mesafe-deneyi.md", outputDir), markdown, "utf8"),
]);
console.log(
  `Rapor yazıldı. OSRM: ${timedOut} zaman aşımı, ${failed} hata, ${partial} kısmi yanıt.`,
);
