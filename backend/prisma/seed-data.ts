import type { BloodType, DonorProfileInput } from "@bdm/shared";
import { DEMO_REQUESTER_EMAIL } from "../src/config/demo.ts";

// Seed verisi (M6). Gerçek kişiler değildir; adlar, telefonlar ve konumlar uydurmadır.
// Bütün seed hesapları bu alan adını kullanır; seed yeniden çalışınca yalnızca bunlar silinip baştan yazılır.
export const SEED_EMAIL_DOMAIN = "seed.test";

// Seed hesaplarının ortak şifresi. Yalnızca yerel geliştirme ve demo için; giriş finalde gelecek.
export const SEED_PASSWORD = "Demo.Sifre1";

// Mesafeler bu noktaya göre: Balcalı Hastanesi (docs/API.md'deki örnek talep).
export const SEED_CENTER = { latitude: 37.0602, longitude: 35.3597 };

export const DEMO_REQUESTER = {
  name: "Demo Talep Eden",
  email: DEMO_REQUESTER_EMAIL,
  phone: "+905550000000",
};

// Admin paneli (B13) için yönetici hesabı. Kayıt formundan admin açılamaz; yalnızca seed oluşturur.
export const ADMIN_USER = {
  name: "Sistem Yöneticisi",
  email: `admin@${SEED_EMAIL_DOMAIN}`,
  phone: "+905550000001",
};

export interface SeedDonor extends DonorProfileInput {
  name: string;
  email: string;
  phone: string;
  isAvailable: boolean;
}

// 20 bağışçı, her kan grubundan en az 2. Türkiye'de sık görülen A Rh+ ve 0 Rh+ 4'er kişi.
// Konumlar Adana merkezinden ilçelere yayılır. Balcalı'ya uzaklık: 5 km içinde 6, 5–10 km 8,
// 10–25 km 3, 25–50 km 3 kişi; yarıçap genişletmesi (5 → 10 → 25 → 50 km) gösterilebilir.
// Örnek talep (A Rh+, 2 ünite, K = 6) 10 km'de durur. 2 kişi müsait değil (uygunluk süzgeci için).
const donor = (
  name: string,
  user: string,
  phone: string,
  bloodType: BloodType,
  [latitude, longitude]: [number, number],
  extra: Partial<Pick<SeedDonor, "gender" | "birthDate" | "lastDonationDate" | "isAvailable">>,
): SeedDonor => ({
  name,
  email: `${user}@${SEED_EMAIL_DOMAIN}`,
  phone,
  bloodType,
  latitude,
  longitude,
  isAvailable: true,
  ...extra,
});

export const SEED_DONORS: SeedDonor[] = [
  donor("Ayşe Yılmaz", "ayse.yilmaz", "+905551000001", "O_NEG", [37.0551, 35.3502], {
    gender: "female",
    birthDate: "1999-04-12",
    lastDonationDate: "2026-05-20",
  }),
  donor("Mehmet Kaya", "mehmet.kaya", "+905551000002", "A_POS", [37.0712, 35.3655], {
    gender: "male",
    birthDate: "1988-09-03",
  }),
  donor("Zeynep Demir", "zeynep.demir", "+905551000003", "B_POS", [37.048, 35.379], {
    gender: "female",
    birthDate: "2001-01-27",
    lastDonationDate: "2026-02-14",
  }),
  donor("Emre Şahin", "emre.sahin", "+905551000004", "O_POS", [37.064, 35.338], {
    gender: "male",
    birthDate: "1994-06-18",
    isAvailable: false,
  }),
  donor("Elif Çelik", "elif.celik", "+905551000005", "A_NEG", [37.044, 35.2945], {
    gender: "female",
    birthDate: "1996-11-02",
  }),
  donor("Burak Aydın", "burak.aydin", "+905551000006", "AB_POS", [37.052, 35.32], {
    gender: "male",
    birthDate: "1985-03-30",
    lastDonationDate: "2025-12-01",
  }),
  donor("Selin Arslan", "selin.arslan", "+905551000007", "O_POS", [37.02, 35.33], {
    gender: "female",
    birthDate: "2000-08-09",
  }),
  donor("Can Koç", "can.koc", "+905551000008", "A_POS", [37.035, 35.315], {
    gender: "male",
    birthDate: "1979-12-15",
    lastDonationDate: "2026-08-25",
  }),
  donor("Merve Öztürk", "merve.ozturk", "+905551000009", "B_NEG", [37.045, 35.28], {
    gender: "female",
    birthDate: "1992-05-21",
  }),
  donor("Hakan Yıldız", "hakan.yildiz", "+905551000010", "O_NEG", [36.9914, 35.326], {
    gender: "male",
    birthDate: "1983-02-08",
    lastDonationDate: "2026-01-10",
  }),
  donor("Büşra Kurt", "busra.kurt", "+905551000011", "A_POS", [36.985, 35.37], {
    gender: "female",
    birthDate: "1998-07-14",
    isAvailable: false,
  }),
  donor("Oğuz Aksoy", "oguz.aksoy", "+905551000012", "AB_NEG", [37.008, 35.315], {
    gender: "male",
    birthDate: "1990-10-05",
  }),
  donor("Esra Polat", "esra.polat", "+905551000013", "O_POS", [36.975, 35.39], {
    gender: "female",
    birthDate: "1987-04-23",
    lastDonationDate: "2026-04-02",
  }),
  donor("Kerem Erdem", "kerem.erdem", "+905551000014", "B_POS", [36.995, 35.27], {
    gender: "male",
    birthDate: "2003-09-17",
  }),
  donor("Gizem Özdemir", "gizem.ozdemir", "+905551000015", "A_NEG", [37.002, 35.425], {
    gender: "female",
    birthDate: "1995-12-29",
  }),
  donor("Serkan Güneş", "serkan.gunes", "+905551000016", "AB_POS", [36.86, 35.29], {
    gender: "male",
    birthDate: "1976-06-11",
    lastDonationDate: "2025-10-30",
  }),
  donor("Deniz Acar", "deniz.acar", "+905551000017", "B_NEG", [36.96, 35.61], {
    gender: "female",
    birthDate: "1993-03-04",
  }),
  donor("Murat Tekin", "murat.tekin", "+905551000018", "AB_NEG", [37.256, 35.06], {
    gender: "male",
    birthDate: "1981-08-19",
  }),
  donor("Ceren Bulut", "ceren.bulut", "+905551000019", "O_POS", [36.918, 34.892], {
    gender: "female",
    birthDate: "1997-02-02",
    lastDonationDate: "2026-06-15",
  }),
  donor("Volkan Taş", "volkan.tas", "+905551000020", "A_POS", [37.028, 35.813], {
    gender: "male",
    birthDate: "1989-11-26",
  }),
];
