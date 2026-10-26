import {
  BLOOD_TYPES,
  BLOOD_TYPE_LABELS,
  URGENCIES,
  URGENCY_LABELS,
  createRequestSchema,
  type BloodType,
  type CreateRequestInput,
  type Urgency,
} from "@bdm/shared";
import type { Coordinates } from "@/components/LocationPicker";

/**
 * Form verilerini createRequestSchema'ya uygun nesneye dönüştürür.
 * Saf fonksiyon olduğu için doğrudan test edilebilir.
 */
export function buildCreateRequestInput(params: {
  patientBloodType: BloodType;
  unitsNeeded: string;
  hospitalName: string;
  urgency: Urgency;
  location: Coordinates | null;
}): { success: true; data: CreateRequestInput } | { success: false; error: string } {
  const { patientBloodType, unitsNeeded, hospitalName, urgency, location } = params;

  if (!location) {
    return {
      success: false,
      error: "Lütfen haritadan hastane konumunu seçin.",
    };
  }

  const result = createRequestSchema.safeParse({
    patientBloodType,
    unitsNeeded: Number(unitsNeeded),
    hospitalName,
    urgency,
    latitude: location.latitude,
    longitude: location.longitude,
  });

  if (!result.success) {
    return {
      success: false,
      error: result.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  return { success: true, data: result.data };
}

export { BLOOD_TYPES, BLOOD_TYPE_LABELS, URGENCIES, URGENCY_LABELS };
