/**
 * Bağışçı Uygunluk Kuralları Modülü (X2 Görevi)
 *
 * Tıbbi standartlara göre bağışçının son bağış tarihi ve yaş kriterlerini denetleyen
 * veritabanından bağımsız saf (pure) fonksiyonlar.
 *
 * Kurallar (CLAUDE.md & Issue #52):
 * 1. Son bağıştan beri geçen gün:
 *    - Erkek ('male'): en az 90 gün
 *    - Kadın ('female'): en az 120 gün
 *    - Cinsiyet bilinmiyorsa: en az 90 gün
 *    - lastDonationDate yoksa: süzgeçten geçer (uygun)
 * 2. Yaş sınırı: 18–65 (tam yıl)
 *    - birthDate yoksa: yaş süzgeci uygulanmaz (uygun)
 *
 * Tarihler UTC gün olarak karşılaştırılır.
 */

export interface DonorEligibilityCandidate {
  gender?: string | null;
  birthDate?: Date | string | null;
  lastDonationDate?: Date | string | null;
}

export const MIN_DONATION_INTERVAL_DAYS_MALE = 90;
export const MIN_DONATION_INTERVAL_DAYS_FEMALE = 120;
export const MIN_DONATION_INTERVAL_DAYS_DEFAULT = MIN_DONATION_INTERVAL_DAYS_MALE;
export const MIN_DONOR_AGE = 18;
export const MAX_DONOR_AGE = 65;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Bağışçının kan bağışına uygun olup olmadığını denetler.
 *
 * @param donor - Bağışçının cinsiyet, doğum tarihi ve son bağış tarihi bilgileri
 * @param today - Referans tarih (varsayılan: new Date())
 * @returns Bağışa uygunsa true, değilse false
 */
export function isEligible(donor: DonorEligibilityCandidate, today: Date = new Date()): boolean {
  if (!donor || typeof donor !== "object") {
    return false;
  }

  const now = new Date(today);
  if (Number.isNaN(now.getTime())) {
    throw new TypeError("Geçerli bir referans tarih verilmelidir.");
  }

  // 1. Son bağış tarihi kontrolü
  if (donor.lastDonationDate !== null && donor.lastDonationDate !== undefined) {
    const lastDonation = new Date(donor.lastDonationDate);
    if (Number.isNaN(lastDonation.getTime())) {
      return false;
    }

    const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const lastUtc = Date.UTC(
      lastDonation.getUTCFullYear(),
      lastDonation.getUTCMonth(),
      lastDonation.getUTCDate(),
    );

    const diffDays = Math.floor((nowUtc - lastUtc) / MS_PER_DAY);
    if (diffDays < 0) {
      return false;
    }

    const minDays =
      donor.gender === "female"
        ? MIN_DONATION_INTERVAL_DAYS_FEMALE
        : MIN_DONATION_INTERVAL_DAYS_DEFAULT;

    if (diffDays < minDays) {
      return false;
    }
  }

  // 2. Yaş kontrolü (18–65)
  if (donor.birthDate !== null && donor.birthDate !== undefined) {
    const birth = new Date(donor.birthDate);
    if (Number.isNaN(birth.getTime())) {
      return false;
    }

    let age = now.getUTCFullYear() - birth.getUTCFullYear();
    const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())) {
      age--;
    }

    if (age < MIN_DONOR_AGE || age > MAX_DONOR_AGE) {
      return false;
    }
  }

  return true;
}
