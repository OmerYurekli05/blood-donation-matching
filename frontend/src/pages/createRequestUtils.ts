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
}):
  | { success: true; data: CreateRequestInput }
  | { success: false; error: string; errorKey: string } {
  const { patientBloodType, unitsNeeded, hospitalName, urgency, location } = params;

  if (!location) {
    return {
      success: false,
      error: "Lütfen haritadan hastane konumunu seçin.",
      errorKey: "locationRequired",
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
    const issue = result.error.issues[0];
    const keys: Record<string, string> = {
      unitsNeeded: "invalidUnits",
      hospitalName: "invalidHospital",
      latitude: "invalidLocation",
      longitude: "invalidLocation",
    };
    return {
      success: false,
      error: issue?.message ?? "Bilgileri kontrol edin.",
      errorKey: keys[String(issue?.path[0])] ?? "invalidForm",
    };
  }

  return { success: true, data: result.data };
}

export { BLOOD_TYPES, BLOOD_TYPE_LABELS, URGENCIES, URGENCY_LABELS };
