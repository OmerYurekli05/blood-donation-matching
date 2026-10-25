/**
 * Eşleştirme Motoru Ana Giriş Modülü (Matching Service)
 *
 * M1 (Uyumluluk Matrisi) ve M2 (Haversine Mesafe) modüllerini dışa aktarır.
 * İlerleyen aşamalarda M3 (yarıçap genişletme) ve M4 (findMatches) bu modüle eklenecektir.
 */

export * from "./types.ts";
export * from "./compatibility.ts";
export * from "./haversine.ts";
export * from "./radius.ts";
export * from "./matcher.ts";
export * from "./osrm.ts";
