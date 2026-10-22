export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Proje kapsamındaki referans Adana merkez noktası (CLAUDE.md & docs/GOREV_DAGILIMI.md)
export const DEFAULT_ADANA_CENTER: [number, number] = [36.9914, 35.3308];

// Kolay test ve demo için Adana ve çevresi önemli sağlık / merkez konumları
export const PRESET_LOCATIONS: { name: string; coords: Coordinates }[] = [
  {
    name: "Adana Merkez (Seyhan)",
    coords: { latitude: 36.9914, longitude: 35.3308 },
  },
  {
    name: "Çukurova Balcalı Hastanesi",
    coords: { latitude: 37.0602, longitude: 35.3597 },
  },
  {
    name: "Adana Şehir Hastanesi (Yüreğir)",
    coords: { latitude: 37.0094, longitude: 35.3585 },
  },
  {
    name: "Seyhan Devlet Hastanesi",
    coords: { latitude: 36.9864, longitude: 35.3175 },
  },
];
