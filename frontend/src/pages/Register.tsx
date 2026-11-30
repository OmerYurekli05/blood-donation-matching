import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useMutation } from "@tanstack/react-query";
import {
  BLOOD_TYPES,
  GENDERS,
  type AuthResponse,
  type BloodType,
  type RegisterInput,
} from "@bdm/shared";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";
import { apiClient } from "@/api/client";
import { getApiErrorInfo, resolveTranslatableError, type TranslatableError } from "@/api/errors";
import { useAuth } from "@/context/AuthContext";
import { buildRegisterInput } from "./registerUtils";
import { useTranslation } from "react-i18next";
import { formatCoordinates } from "@/i18n/format";

/** Maps known Turkish validation messages from buildRegisterInput to register.* translation keys. */
const VALIDATION_KEY_MAP: Record<string, string> = {
  "Lütfen haritadan konumunuzu seçin.": "register.locationRequired",
  "Lütfen kan grubunuzu seçin.": "register.bloodTypeRequired",
  "Geçerli bir doğum tarihi girin.": "register.invalidBirthDate",
  "Bağışçı 18 ile 65 yaş arasında olmalıdır.": "register.ageOutOfRange",
  "Geçerli bir son bağış tarihi girin.": "register.invalidLastDonationDate",
  "Son bağış tarihi gelecekte bir tarih olamaz.": "register.futureDonationDate",
  "Bilgileri kontrol edin.": "register.validationFallback",
  "Devam etmek için açık rıza onayı gerekli.": "register.consentRequired",
  "Ad gerekli.": "register.nameRequired",
  "Ad en az 2 karakter olmalı.": "register.nameMin",
  "Ad en fazla 100 karakter olabilir.": "register.nameMax",
  "E-posta gerekli.": "register.emailRequired",
  "Geçerli bir e-posta adresi girin.": "register.emailInvalid",
  "Şifre gerekli.": "register.passwordRequired",
  "Şifre en az 8 karakter olmalı.": "register.passwordMin",
  "Şifre en fazla 72 karakter olabilir.": "register.passwordMax",
  "Telefon numarası 05XX XXX XX XX biçiminde olmalı.": "register.phoneInvalid",
  "Enlem bir sayı olmalı.": "register.latitudeInvalid",
  "Enlem -90 ile 90 arasında olmalı.": "register.latitudeRange",
  "Boylam bir sayı olmalı.": "register.longitudeInvalid",
  "Boylam -180 ile 180 arasında olmalı.": "register.longitudeRange",
};

function toTranslatableValidation(message: string): TranslatableError {
  const key = VALIDATION_KEY_MAP[message];

  return {
    type: "validation",
    key: key || "",
    fallback: message,
  };
}

export default function Register() {
  const { t } = useTranslation();
  const { loginWithResponse } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [role, setRole] = useState<"donor" | "requester">(() =>
    searchParams.get("role") === "requester" ? "requester" : "donor",
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodType, setBloodType] = useState<BloodType>("A_POS");
  const [gender, setGender] = useState<string>("");
  const [birthDate, setBirthDate] = useState<string>("");
  const [lastDonationDate, setLastDonationDate] = useState<string>("");
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(null);
  const [hasConsent, setHasConsent] = useState(false);
  const [validationError, setValidationError] = useState<TranslatableError | null>(null);

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterInput) => {
      const response = await apiClient.post<AuthResponse>("/auth/register", data);
      return response.data;
    },
    onSuccess: (data) => {
      loginWithResponse(data);
      if (data.user.role === "requester") {
        void navigate("/requests/new");
      } else {
        void navigate("/donor");
      }
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    if (!hasConsent) {
      setValidationError(toTranslatableValidation("Devam etmek için açık rıza onayı gerekli."));
      return;
    }

    const result = buildRegisterInput({
      role,
      name,
      email,
      password,
      phone,
      bloodType,
      gender,
      birthDate,
      lastDonationDate,
      selectedLocation,
    });

    if (!result.success) {
      setValidationError(toTranslatableValidation(result.error));
      return;
    }

    registerMutation.mutate(result.data);
  }

  const displayedValidationError = validationError?.key
    ? t(validationError.key, {
        defaultValue: validationError.fallback,
      })
    : (validationError?.fallback ?? "");
  const apiError = registerMutation.isError ? getApiErrorInfo(registerMutation.error) : null;
  const displayedApiError = resolveTranslatableError(apiError, t);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          {role === "donor" ? t("register.donorTitle") : t("register.requesterTitle")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {role === "donor" ? t("register.donorDescription") : t("register.requesterDescription")}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 ui-panel p-5 sm:p-8">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">{t("register.roleFieldset")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              htmlFor="role-donor"
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                role === "donor"
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <input
                type="radio"
                id="role-donor"
                name="role"
                value="donor"
                checked={role === "donor"}
                onChange={() => setRole("donor")}
                className="ui-choice size-4 shrink-0"
              />
              <span className="text-sm font-medium">{t("register.roleDonor")}</span>
            </label>

            <label
              htmlFor="role-requester"
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                role === "requester"
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <input
                type="radio"
                id="role-requester"
                name="role"
                value="requester"
                checked={role === "requester"}
                onChange={() => setRole("requester")}
                className="ui-choice size-4 shrink-0"
              />
              <span className="text-sm font-medium">{t("register.roleRequester")}</span>
            </label>
          </div>
        </fieldset>

        <fieldset className="min-w-0 border-t border-border">
          <legend className="pr-3 text-sm font-semibold text-primary">
            {t("register.personalSection")}
          </legend>
          <div className="grid gap-4 pt-3 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="name" className="block text-sm font-medium">
                {t("register.name")}
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                className="ui-field w-full"
                placeholder={t("register.namePlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium">
                {t("register.email")}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                className="ui-field w-full"
                placeholder={t("register.emailPlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium">
                {t("register.password")}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                className="ui-field w-full"
                placeholder={t("register.passwordPlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="phone" className="block text-sm font-medium">
                {role === "donor" ? t("register.phoneRequired") : t("register.phoneOptional")}
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required={role === "donor"}
                maxLength={20}
                autoComplete="tel"
                className="ui-field w-full"
                placeholder={t("register.phonePlaceholder")}
              />
            </div>
          </div>
        </fieldset>

        {role === "donor" && (
          <fieldset className="min-w-0 border-t border-border">
            <legend className="pr-3 text-sm font-semibold text-primary">
              {t("register.donationSection")}
            </legend>
            <div className="grid gap-4 pt-3 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="bloodType" className="block text-sm font-medium">
                  {t("register.bloodType")}
                </label>
                <select
                  id="bloodType"
                  value={bloodType}
                  onChange={(event) => setBloodType(event.target.value as BloodType)}
                  className="ui-field w-full"
                >
                  {BLOOD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(`enums.bloodType.${type}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="gender" className="block text-sm font-medium">
                  {t("register.gender")}
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  className="ui-field w-full"
                >
                  <option value="">{t("register.genderDefault")}</option>
                  {GENDERS.map((type) => (
                    <option key={type} value={type}>
                      {t(`enums.gender.${type}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="birthDate" className="block text-sm font-medium">
                  {t("register.birthDate")}
                </label>
                <input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                  className="ui-field w-full"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="lastDonationDate" className="block text-sm font-medium">
                  {t("register.lastDonationDate")}
                </label>
                <input
                  id="lastDonationDate"
                  type="date"
                  value={lastDonationDate}
                  onChange={(event) => setLastDonationDate(event.target.value)}
                  className="ui-field w-full"
                />
              </div>

              <p className="text-xs text-muted-foreground sm:col-span-2">
                {t("register.donorFieldsHint")}
              </p>
            </div>
          </fieldset>
        )}

        {role === "donor" && (
          <fieldset className="min-w-0 space-y-3 border-t border-border pt-3">
            <legend className="pr-3 text-sm font-semibold text-primary">
              {t("register.locationSection")}
            </legend>
            <LocationPicker
              value={selectedLocation}
              onChange={setSelectedLocation}
              label={t("register.locationLabel")}
              helperText={t("register.locationHelper")}
              pinColor="#2563eb"
              height="300px"
            />

            {selectedLocation && (
              <p className="rounded-lg bg-muted/50 p-3 text-sm">
                {t("register.selectedCoordinates")}{" "}
                {formatCoordinates(selectedLocation.latitude, 6)} ·{" "}
                {formatCoordinates(selectedLocation.longitude, 6)}
              </p>
            )}
          </fieldset>
        )}
        <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-accent p-4 sm:p-5">
          <input
            id="kvkk-consent"
            type="checkbox"
            checked={hasConsent}
            onChange={(event) => setHasConsent(event.target.checked)}
            className="ui-choice mt-1 size-5 shrink-0"
          />
          <div className="space-y-2 text-sm">
            <label htmlFor="kvkk-consent" className="cursor-pointer">
              {t("register.consentLabel")}
            </label>
            <p>
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                {t("register.consentLink")}
              </a>
            </p>
          </div>
        </div>
        {displayedValidationError && (
          <p role="alert" className="ui-error">
            {displayedValidationError}
          </p>
        )}

        {displayedApiError && (
          <p role="alert" className="ui-error">
            {displayedApiError}
          </p>
        )}

        {registerMutation.isSuccess && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {t("register.successMessage")}
          </p>
        )}

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="ui-primary w-full text-base"
        >
          {registerMutation.isPending
            ? t("register.submitting")
            : role === "donor"
              ? t("register.submitDonor")
              : t("register.submitRequester")}
        </button>
      </form>
    </div>
  );
}
