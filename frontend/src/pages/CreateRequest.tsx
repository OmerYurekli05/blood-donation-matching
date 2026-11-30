import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import {
  BLOOD_TYPES,
  URGENCIES,
  type BloodType,
  type CreateRequestInput,
  type Urgency,
} from "@bdm/shared";
import type { BloodRequestResponse } from "@bdm/shared";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";
import { apiClient } from "@/api/client";
import { getApiErrorInfo, resolveTranslatableError, type TranslatableError } from "@/api/errors";
import { useTranslation } from "react-i18next";
import { formatCoordinates } from "@/i18n/format";
import { buildCreateRequestInput } from "./createRequestUtils";

export default function CreateRequest() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [patientBloodType, setPatientBloodType] = useState<BloodType>("A_POS");
  const [unitsNeeded, setUnitsNeeded] = useState("1");
  const [hospitalName, setHospitalName] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("critical");
  const [hospitalLocation, setHospitalLocation] = useState<Coordinates | null>(null);
  const [validationError, setValidationError] = useState<TranslatableError | null>(null);

  const createMutation = useMutation({
    mutationFn: async (data: CreateRequestInput) => {
      const response = await apiClient.post<BloodRequestResponse>("/requests", data);
      return response.data;
    },
    onSuccess: (data) => {
      void navigate(`/requests/${data.request.id}`);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    const result = buildCreateRequestInput({
      patientBloodType,
      unitsNeeded,
      hospitalName,
      urgency,
      location: hospitalLocation,
    });

    if (!result.success) {
      setValidationError({ type: "validation", key: result.errorKey, fallback: result.error });
      return;
    }

    createMutation.mutate(result.data);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          {t("createRequest.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("createRequest.description")}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Hasta Kan Grubu */}
          <div className="space-y-2">
            <label htmlFor="patientBloodType" className="block text-sm font-medium">
              {t("createRequest.bloodType")}
            </label>
            <select
              id="patientBloodType"
              value={patientBloodType}
              onChange={(event) => setPatientBloodType(event.target.value as BloodType)}
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
            >
              {BLOOD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`enums.bloodType.${type}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Gereken Ünite */}
          <div className="space-y-2">
            <label htmlFor="unitsNeeded" className="block text-sm font-medium">
              {t("createRequest.units")}
            </label>
            <input
              id="unitsNeeded"
              type="number"
              min={1}
              max={10}
              value={unitsNeeded}
              onChange={(event) => setUnitsNeeded(event.target.value)}
              required
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="1"
            />
          </div>

          {/* Hastane Adı */}
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="hospitalName" className="block text-sm font-medium">
              {t("createRequest.hospital")}
            </label>
            <input
              id="hospitalName"
              type="text"
              value={hospitalName}
              onChange={(event) => setHospitalName(event.target.value)}
              required
              minLength={2}
              maxLength={150}
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder={t("createRequest.hospitalPlaceholder")}
            />
          </div>

          {/* Aciliyet */}
          <div className="space-y-2 sm:col-span-2">
            <label htmlFor="urgency" className="block text-sm font-medium">
              {t("createRequest.urgency")}
            </label>
            <select
              id="urgency"
              value={urgency}
              onChange={(event) => setUrgency(event.target.value as Urgency)}
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
            >
              {URGENCIES.map((u) => (
                <option key={u} value={u}>
                  {t(`enums.urgency.${u}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Haritadan Konum */}
        <LocationPicker
          value={hospitalLocation}
          onChange={setHospitalLocation}
          label={t("createRequest.location")}
          helperText={t("createRequest.locationHelp")}
          pinColor="#dc2626"
          height="300px"
          className="[&_[data-testid=map-container]]:md:!h-[400px]"
        />

        {hospitalLocation && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg text-sm flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">{t("createRequest.selectedLocation")}</span>
            <span className="font-mono font-medium text-foreground break-all">
              {formatCoordinates(hospitalLocation.latitude, 6)} ·{" "}
              {formatCoordinates(hospitalLocation.longitude, 6)}
            </span>
          </div>
        )}

        {/* Doğrulama hatası */}
        {validationError && (
          <p role="alert" className="text-sm text-red-600">
            {t(`createRequest.${validationError.key}`, { defaultValue: validationError.fallback })}
          </p>
        )}

        {/* Sunucu hatası */}
        {createMutation.isError && (
          <p role="alert" className="text-sm text-red-600">
            {resolveTranslatableError(getApiErrorInfo(createMutation.error), t)}
          </p>
        )}

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="w-full rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50 min-h-[44px] text-base"
        >
          {t(createMutation.isPending ? "createRequest.submitting" : "createRequest.submit")}
        </button>
      </form>
    </div>
  );
}
