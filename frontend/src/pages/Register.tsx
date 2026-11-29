import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useMutation } from "@tanstack/react-query";
import {
  BLOOD_TYPES,
  BLOOD_TYPE_LABELS,
  GENDERS,
  GENDER_LABELS,
  type AuthResponse,
  type BloodType,
  type RegisterInput,
} from "@bdm/shared";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";
import { useAuth } from "@/context/AuthContext";
import { buildRegisterInput } from "./registerUtils";

export default function Register() {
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
  const [validationError, setValidationError] = useState("");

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
    setValidationError("");
    if (!hasConsent) {
      setValidationError("Devam etmek için açık rıza onayı gerekli.");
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
      setValidationError(result.error);
      return;
    }

    registerMutation.mutate(result.data);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {role === "donor" ? "Gönüllü Bağışçı Kaydı" : "Kan Talep Eden Kaydı"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {role === "donor"
            ? "Kan bağışçısı olmak için bilgilerinizi doldurun ve haritadan konumunuzu seçin."
            : "Acil kan talebinde bulunmak için bilgilerinizi doldurun."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm"
      >
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Kayıt Türü</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              htmlFor="role-donor"
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                role === "donor"
                  ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/20"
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
                className="h-4 w-4 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium">Bağışçı olmak istiyorum</span>
            </label>

            <label
              htmlFor="role-requester"
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                role === "requester"
                  ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/20"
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
                className="h-4 w-4 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium">Kan talep etmek istiyorum</span>
            </label>
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-medium">
              Ad Soyad *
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
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="Adınız ve soyadınız"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium">
              E-posta *
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="ornek@email.com"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium">
              Şifre *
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
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="En az 8 karakter"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="phone" className="block text-sm font-medium">
              {role === "donor" ? "Telefon *" : "Telefon (isteğe bağlı)"}
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required={role === "donor"}
              maxLength={20}
              autoComplete="tel"
              className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
              placeholder="05XXXXXXXXX"
            />
          </div>

          {role === "donor" && (
            <>
              <div className="space-y-2">
                <label htmlFor="bloodType" className="block text-sm font-medium">
                  Kan Grubu *
                </label>
                <select
                  id="bloodType"
                  value={bloodType}
                  onChange={(event) => setBloodType(event.target.value as BloodType)}
                  className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
                >
                  {BLOOD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {BLOOD_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="gender" className="block text-sm font-medium">
                  Cinsiyet (isteğe bağlı)
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
                >
                  <option value="">Belirtmek istemiyorum</option>
                  {GENDERS.map((type) => (
                    <option key={type} value={type}>
                      {GENDER_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="birthDate" className="block text-sm font-medium">
                  Doğum Tarihi (isteğe bağlı)
                </label>
                <input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="lastDonationDate" className="block text-sm font-medium">
                  Son Bağış Tarihi (isteğe bağlı)
                </label>
                <input
                  id="lastDonationDate"
                  type="date"
                  value={lastDonationDate}
                  onChange={(event) => setLastDonationDate(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background p-3 min-h-[44px] text-base"
                />
              </div>

              <p className="text-xs text-muted-foreground sm:col-span-2">
                Bu bilgiler yalnızca bağışa uygun olup olmadığınızı hesaplamak için kullanılır.
              </p>
            </>
          )}
        </div>

        {role === "donor" && (
          <>
            <LocationPicker
              value={selectedLocation}
              onChange={setSelectedLocation}
              label="Bağışçı Konumu *"
              helperText="Bulunduğunuz konumu haritadan seçin."
              pinColor="#2563eb"
              height="300px"
            />

            {selectedLocation && (
              <p className="rounded-lg bg-muted/50 p-3 text-sm">
                Seçilen koordinatlar: {selectedLocation.latitude.toFixed(6)},{" "}
                {selectedLocation.longitude.toFixed(6)}
              </p>
            )}
          </>
        )}
        <div className="flex items-start gap-3 rounded-lg border border-border p-4">
          <input
            id="kvkk-consent"
            type="checkbox"
            checked={hasConsent}
            onChange={(event) => setHasConsent(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0"
          />
          <div className="space-y-2 text-sm">
            <label htmlFor="kvkk-consent" className="cursor-pointer">
              Kişisel verilerimin (konum, kan grubu ve sağlık bilgileri) kan bağışı eşleştirmesi
              amacıyla işlenmesine açık rıza veriyorum.
            </label>
            <p>
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-600 underline"
              >
                Aydınlatma metni
              </a>
            </p>
          </div>
        </div>
        {validationError && (
          <p role="alert" className="text-sm text-red-600">
            {validationError}
          </p>
        )}

        {registerMutation.isError && (
          <p role="alert" className="text-sm text-red-600">
            {getApiErrorMessage(registerMutation.error)}
          </p>
        )}

        {registerMutation.isSuccess && (
          <p role="status" className="text-sm text-green-700">
            Kaydınız başarıyla oluşturuldu!
          </p>
        )}

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 min-h-[44px] text-base"
        >
          {registerMutation.isPending
            ? "Kaydediliyor..."
            : role === "donor"
              ? "Bağışçı Olarak Kaydol"
              : "Talep Eden Olarak Kaydol"}
        </button>
      </form>
    </div>
  );
}
