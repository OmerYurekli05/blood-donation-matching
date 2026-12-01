import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BLOOD_TYPES,
  updateDonorProfileSchema,
  type UserDto,
  type UpdateDonorProfileInput,
} from "@bdm/shared";
import { useTranslation } from "react-i18next";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";
import IncomingRequests from "@/components/IncomingRequests";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";
import { formatDate } from "@/i18n/format";

interface DonorProfileResponse {
  user: UserDto;
}

// Doğum ve son bağış tarihi "YYYY-AA-GG" biçiminde gelir. UTC ile biçimlenir ki saat dilimi
// günü kaydırmasın: "1999-04-12" → TR "12 Nisan 1999", EN "April 12, 1999".
function formatDayOnly(isoDate: string): string {
  return formatDate(isoDate, { dateStyle: "long", timeZone: "UTC" });
}

export default function DonorDashboard() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [gender, setGender] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [lastDonationDate, setLastDonationDate] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(null);
  const [validationError, setValidationError] = useState("");
  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const profileData: UpdateDonorProfileInput = {
        name,
        phone,
        bloodType: bloodType as UpdateDonorProfileInput["bloodType"],
        gender: gender ? (gender as UpdateDonorProfileInput["gender"]) : null,
        birthDate: birthDate || null,
        lastDonationDate: lastDonationDate || null,
        ...(selectedLocation
          ? {
              latitude: selectedLocation.latitude,
              longitude: selectedLocation.longitude,
            }
          : {}),
      };

      const validation = updateDonorProfileSchema.safeParse(profileData);

      if (!validation.success) {
        throw new Error(validation.error.issues[0]?.message ?? t("donorDashboard.checkProfile"));
      }

      const response = await apiClient.put<DonorProfileResponse>("/donors/me", validation.data);

      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["donor-me"] });
      setIsEditing(false);
      setValidationError("");
    },
    onError: (error) => {
      setValidationError(getApiErrorMessage(error));
    },
  });
  function handleEditProfile() {
    if (!data?.user.donor) return;

    setName(data.user.name);
    setPhone(data.user.phone ?? "");
    setBloodType(data.user.donor.bloodType);
    setGender(data.user.donor.gender ?? "");
    setBirthDate(data.user.donor.birthDate ?? "");
    setLastDonationDate(data.user.donor.lastDonationDate ?? "");
    setSelectedLocation(
      data.user.donor.latitude != null && data.user.donor.longitude != null
        ? {
            latitude: data.user.donor.latitude,
            longitude: data.user.donor.longitude,
          }
        : null,
    );

    setIsEditing(true);
  }
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["donor-me"],
    queryFn: async () => {
      const response = await apiClient.get<DonorProfileResponse>("/donors/me");
      return response.data;
    },
  });
  const availabilityMutation = useMutation({
    mutationFn: async (isAvailable: boolean) => {
      const response = await apiClient.patch<DonorProfileResponse>("/donors/me/availability", {
        isAvailable,
      });
      return response.data;
    },

    onMutate: async (isAvailable: boolean) => {
      await queryClient.cancelQueries({ queryKey: ["donor-me"] });

      const previousProfile = queryClient.getQueryData<DonorProfileResponse>(["donor-me"]);

      queryClient.setQueryData<DonorProfileResponse>(["donor-me"], (current) => {
        if (!current?.user.donor) return current;

        return {
          ...current,
          user: {
            ...current.user,
            donor: {
              ...current.user.donor,
              isAvailable,
            },
          },
        };
      });

      return { previousProfile };
    },
    onError: (_error, _isAvailable, context) => {
      if (context?.previousProfile) {
        queryClient.setQueryData(["donor-me"], context.previousProfile);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["donor-me"] });
    },
  });
  if (isPending) {
    return <p className="p-6">{t("donorDashboard.loading")}</p>;
  }

  if (isError) {
    return (
      <p role="alert" className="p-6 text-destructive">
        {getApiErrorMessage(error)}
      </p>
    );
  }

  const donor = data.user.donor;
  const notSpecified = t("donorDashboard.notSpecified");

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("donorDashboard.title")}</h1>

      <section className="rounded-lg border p-5">
        <h2 className="text-xl font-semibold">{t("donorDashboard.profileTitle")}</h2>
        <button
          type="button"
          onClick={handleEditProfile}
          className="mt-3 rounded-lg border px-4 py-2 hover:bg-muted"
        >
          {t("donorDashboard.editProfile")}
        </button>
        <p className="mt-3">
          {t("donorDashboard.name")}: {data.user.name}
        </p>
        <p>
          {t("donorDashboard.email")}: {data.user.email}
        </p>
        <p>
          {t("donorDashboard.phone")}: {data.user.phone ?? notSpecified}
        </p>
        <p>
          {t("donorDashboard.bloodType")}:{" "}
          {donor ? t(`enums.bloodType.${donor.bloodType}`) : notSpecified}
        </p>
        <p>
          {t("donorDashboard.gender")}:{" "}
          {donor?.gender ? t(`enums.gender.${donor.gender}`) : notSpecified}
        </p>
        <p>
          {t("donorDashboard.birthDate")}:{" "}
          {donor?.birthDate ? formatDayOnly(donor.birthDate) : notSpecified}
        </p>
        <p>
          {t("donorDashboard.lastDonationDate")}:{" "}
          {donor?.lastDonationDate ? formatDayOnly(donor.lastDonationDate) : notSpecified}
        </p>
        {!isEditing && data.user.donor?.latitude != null && data.user.donor?.longitude != null && (
          <LocationPicker
            value={{
              latitude: data.user.donor.latitude,
              longitude: data.user.donor.longitude,
            }}
            disabled
            showInputs={false}
            showPresets={false}
            label={t("donorDashboard.savedLocation")}
            helperText={t("donorDashboard.savedLocationHelp")}
            height="200px"
            className="mt-4"
          />
        )}
        {isEditing && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateProfileMutation.mutate();
            }}
            className="mt-6 space-y-4 border-t pt-5"
          >
            <h3 className="text-lg font-semibold">{t("donorDashboard.editTitle")}</h3>

            <div>
              <label htmlFor="name">{t("donorDashboard.fullName")}</label>
              <input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border p-3"
                required
              />
            </div>

            <div>
              <label htmlFor="phone">{t("donorDashboard.phone")}</label>
              <input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label htmlFor="bloodType">{t("donorDashboard.bloodTypeLabel")}</label>
              <select
                id="bloodType"
                value={bloodType}
                onChange={(event) => setBloodType(event.target.value)}
                className="w-full rounded-lg border p-3"
              >
                {BLOOD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`enums.bloodType.${type}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gender">{t("donorDashboard.gender")}</label>
              <select
                id="gender"
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="w-full rounded-lg border p-3"
              >
                <option value="">{notSpecified}</option>
                <option value="male">{t("enums.gender.male")}</option>
                <option value="female">{t("enums.gender.female")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="birthDate">{t("donorDashboard.birthDateLabel")}</label>
              <input
                id="birthDate"
                type="date"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label htmlFor="lastDonationDate">{t("donorDashboard.lastDonationDateLabel")}</label>
              <input
                id="lastDonationDate"
                type="date"
                value={lastDonationDate}
                onChange={(event) => setLastDonationDate(event.target.value)}
                className="w-full rounded-lg border p-3"
              />
            </div>
            <div>
              <LocationPicker
                value={selectedLocation}
                onChange={setSelectedLocation}
                label={t("donorDashboard.donationLocation")}
                helperText={t("donorDashboard.donationLocationHelp")}
                height="280px"
              />
            </div>

            {validationError && (
              <p role="alert" className="text-sm text-destructive">
                {validationError}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setValidationError("");
              }}
              className="rounded-lg border px-5 py-3"
            >
              {t("donorDashboard.cancel")}
            </button>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="rounded-lg bg-primary px-5 py-3 text-primary-foreground disabled:opacity-50"
            >
              {updateProfileMutation.isPending
                ? t("donorDashboard.saving")
                : t("donorDashboard.save")}
            </button>
          </form>
        )}
      </section>
      <section className="rounded-lg border p-5">
        <h2 className="text-xl font-semibold">{t("donorDashboard.availabilityTitle")}</h2>

        <p className="mt-3">
          {t("donorDashboard.status")}:{" "}
          {donor?.isAvailable ? t("donorDashboard.available") : t("donorDashboard.unavailable")}
        </p>

        <button
          type="button"
          disabled={availabilityMutation.isPending || !data.user.donor}
          onClick={() => availabilityMutation.mutate(!data.user.donor!.isAvailable)}
          className="mt-4 rounded-lg bg-primary px-4 py-3 text-primary-foreground disabled:opacity-50"
        >
          {availabilityMutation.isPending
            ? t("donorDashboard.updating")
            : donor?.isAvailable
              ? t("donorDashboard.setUnavailable")
              : t("donorDashboard.setAvailable")}
        </button>

        {availabilityMutation.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {getApiErrorMessage(availabilityMutation.error)}
          </p>
        )}
      </section>
      <IncomingRequests />
    </main>
  );
}
