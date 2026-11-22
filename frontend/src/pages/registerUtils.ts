import { registerSchema, type BloodType, type Gender, type RegisterInput } from "@bdm/shared";
import type { Coordinates } from "@/components/LocationPicker";

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: "donor" | "requester";
  bloodType?: BloodType;
  selectedLocation?: Coordinates | null;
  gender?: string; // "" | "male" | "female"
  birthDate?: string; // YYYY-MM-DD or ""
  lastDonationDate?: string; // YYYY-MM-DD or ""
}

/**
 * Verilen tarih metninin geçerli bir Gregoryen takvim tarihi olup olmadığını denetler.
 * JavaScript Date rollover davranışını (örn. 2026-02-30 -> 2026-03-02) engelleyerek
 * takvimde var olmayan tarihleri reddeder.
 */
export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/**
 * Verilen doğum tarihi için yaş hesaplar.
 */
export function calculateAge(birthDateStr: string, referenceDate: Date = new Date()): number {
  const [yearStr, monthStr, dayStr] = birthDateStr.split("-");
  const birthYear = parseInt(yearStr, 10);
  const birthMonth = parseInt(monthStr, 10) - 1;
  const birthDay = parseInt(dayStr, 10);

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();
  const refDay = referenceDate.getDate();

  let age = refYear - birthYear;
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age--;
  }
  return age;
}

/**
 * Verilen tarihin referans tarihe (varsayılan bugün) göre gelecekte olup olmadığını denetler.
 */
export function isFutureDate(dateStr: string, referenceDate: Date = new Date()): boolean {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);

  const targetDate = new Date(year, month, day);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return targetDate.getTime() > today.getTime();
}

/**
 * Kayıt formu verilerini doğrular ve role göre registerSchema'ya uygun payload üretir.
 * - requester için: { name, email, password, phone?, role: "requester" } döner, donor alanı içermez.
 * - donor için: donor nesnesi zorunludur; boş bırakılan isteğe bağlı alanlar hariç tutulur.
 */
export function buildRegisterInput(
  data: RegisterFormData,
  referenceDate: Date = new Date(),
): { success: true; data: RegisterInput } | { success: false; error: string } {
  const role = data.role ?? "donor";
  const trimmedPhone = data.phone?.trim();

  if (role === "requester") {
    const parseResult = registerSchema.safeParse({
      name: data.name,
      email: data.email,
      password: data.password,
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      role: "requester",
    });

    if (!parseResult.success) {
      return {
        success: false,
        error: parseResult.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
      };
    }

    return {
      success: true,
      data: parseResult.data,
    };
  }

  // donor rolü doğrulaması
  if (!data.selectedLocation) {
    return {
      success: false,
      error: "Lütfen haritadan konumunuzu seçin.",
    };
  }

  if (!data.bloodType) {
    return {
      success: false,
      error: "Lütfen kan grubunuzu seçin.",
    };
  }

  const trimmedBirthDate = data.birthDate?.trim();
  if (trimmedBirthDate) {
    if (!isValidCalendarDate(trimmedBirthDate)) {
      return {
        success: false,
        error: "Geçerli bir doğum tarihi girin.",
      };
    }
    const age = calculateAge(trimmedBirthDate, referenceDate);
    if (age < 18 || age > 65) {
      return {
        success: false,
        error: "Bağışçı 18 ile 65 yaş arasında olmalıdır.",
      };
    }
  }

  const trimmedLastDonationDate = data.lastDonationDate?.trim();
  if (trimmedLastDonationDate) {
    if (!isValidCalendarDate(trimmedLastDonationDate)) {
      return {
        success: false,
        error: "Geçerli bir son bağış tarihi girin.",
      };
    }
    if (isFutureDate(trimmedLastDonationDate, referenceDate)) {
      return {
        success: false,
        error: "Son bağış tarihi gelecekte bir tarih olamaz.",
      };
    }
  }

  const donorPayload: {
    bloodType: BloodType;
    latitude: number;
    longitude: number;
    gender?: Gender;
    birthDate?: string;
    lastDonationDate?: string;
  } = {
    bloodType: data.bloodType,
    latitude: data.selectedLocation.latitude,
    longitude: data.selectedLocation.longitude,
  };

  if (data.gender === "male" || data.gender === "female") {
    donorPayload.gender = data.gender;
  }

  if (trimmedBirthDate) {
    donorPayload.birthDate = trimmedBirthDate;
  }

  if (trimmedLastDonationDate) {
    donorPayload.lastDonationDate = trimmedLastDonationDate;
  }

  const parseResult = registerSchema.safeParse({
    name: data.name,
    email: data.email,
    password: data.password,
    ...(trimmedPhone ? { phone: trimmedPhone } : {}),
    role: "donor",
    donor: donorPayload,
  });

  if (!parseResult.success) {
    return {
      success: false,
      error: parseResult.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  return {
    success: true,
    data: parseResult.data,
  };
}
