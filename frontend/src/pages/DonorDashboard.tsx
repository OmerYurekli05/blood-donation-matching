import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    BLOOD_TYPE_LABELS,
    updateDonorProfileSchema,
    type UserDto,
    type UpdateDonorProfileInput,
    type DonorMatchesResponse,
} from "@bdm/shared";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/api/errors";
import LocationPicker, { type Coordinates } from "@/components/LocationPicker";

interface DonorProfileResponse {
    user: UserDto;
}

export default function DonorDashboard() {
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
                phone: phone || null,
                bloodType: bloodType as UpdateDonorProfileInput["bloodType"],
                gender: gender
                    ? (gender as UpdateDonorProfileInput["gender"])
                    : null,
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
                throw new Error(
                    validation.error.issues[0]?.message ??
                    "Profil bilgilerini kontrol edin."
                );
            }

            const response = await apiClient.put<DonorProfileResponse>(
                "/donors/me",
                validation.data
            );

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
    const {
        data,
        isPending,
        isError,
        error,
    } = useQuery({
        queryKey: ["donor-me"],
        queryFn: async () => {
            const response =
                await apiClient.get<DonorProfileResponse>("/donors/me");
            return response.data;
        },
    });
    const {
        data: matchesData,
        isPending: matchesLoading,
        isError: matchesError,
    } = useQuery<DonorMatchesResponse>({
        queryKey: ["donor-matches"],
        queryFn: async () => {
            const response = await apiClient.get<DonorMatchesResponse>(
                "/donors/me/matches"
            );
            return response.data;
        },
    });
    const availabilityMutation = useMutation({
        mutationFn: async (isAvailable: boolean) => {
            const response = await apiClient.patch<DonorProfileResponse>(
                "/donors/me/availability",
                { isAvailable },
            );
            return response.data;
        },

        onMutate: async (isAvailable: boolean) => {
            await queryClient.cancelQueries({ queryKey: ["donor-me"] });

            const previousProfile =
                queryClient.getQueryData<DonorProfileResponse>(["donor-me"]);

            queryClient.setQueryData<DonorProfileResponse>(
                ["donor-me"],
                (current) => {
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
                },
            );

            return { previousProfile };
        },
        onError: (_error, _isAvailable, context) => {
            if (context?.previousProfile) {
                queryClient.setQueryData(
                    ["donor-me"],
                    context.previousProfile,
                );
            }
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ["donor-me"] });
        },

    });
    if (isPending) {
        return <p className="p-6">Bağışçı bilgileri yükleniyor...</p>;
    }

    if (isError) {
        return (
            <p role="alert" className="p-6 text-destructive">
                {getApiErrorMessage(error)}
            </p>
        );
    }

    return (
        <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
            <h1 className="text-2xl font-bold sm:text-3xl">
                Bağışçı Panelim
            </h1>

            <section className="rounded-lg border p-5">
                <h2 className="text-xl font-semibold">Profil Bilgilerim</h2>
                <button
                    type="button"
                    onClick={handleEditProfile}
                    className="mt-3 rounded-lg border px-4 py-2 hover:bg-muted"
                >
                    Profili Düzenle
                </button>
                <p className="mt-3">Ad: {data.user.name}</p>
                <p>E-posta: {data.user.email}</p>
                <p>Telefon: {data.user.phone ?? "Belirtilmemiş"}</p>
                <p>
                    Kan grubu:{" "}
                    {data.user.donor
                        ? BLOOD_TYPE_LABELS[data.user.donor.bloodType]
                        : "Belirtilmemiş"}
                </p>
                <p>
                    Cinsiyet:{" "}
                    {data.user.donor?.gender === "male"
                        ? "Erkek"
                        : data.user.donor?.gender === "female"
                            ? "Kadın"
                            : "Belirtilmemiş"}
                </p>
                <p>
                    Doğum tarihi:{" "}
                    {data.user.donor?.birthDate ?? "Belirtilmemiş"}
                </p>
                <p>
                    Son bağış tarihi:{" "}
                    {data.user.donor?.lastDonationDate ?? "Belirtilmemiş"}
                </p>
                {isEditing && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            updateProfileMutation.mutate();
                        }}
                        className="mt-6 space-y-4 border-t pt-5"
                    >
                        <h3 className="text-lg font-semibold">Profilimi Düzenle</h3>

                        <div>
                            <label htmlFor="name">Ad Soyad</label>
                            <input
                                id="name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                className="w-full rounded-lg border p-3"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="phone">Telefon</label>
                            <input
                                id="phone"
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                        <div>
                            <label htmlFor="bloodType">Kan Grubu</label>
                            <select
                                id="bloodType"
                                value={bloodType}
                                onChange={(event) => setBloodType(event.target.value)}
                                className="w-full rounded-lg border p-3"
                            >
                                {Object.entries(BLOOD_TYPE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="gender">Cinsiyet</label>
                            <select
                                id="gender"
                                value={gender}
                                onChange={(event) => setGender(event.target.value)}
                                className="w-full rounded-lg border p-3"
                            >
                                <option value="">Belirtilmemiş</option>
                                <option value="male">Erkek</option>
                                <option value="female">Kadın</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="birthDate">Doğum Tarihi</label>
                            <input
                                id="birthDate"
                                type="date"
                                value={birthDate}
                                onChange={(event) => setBirthDate(event.target.value)}
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                        <div>
                            <label htmlFor="lastDonationDate">Son Bağış Tarihi</label>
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
                                label="Bağış Konumum"
                                helperText="Haritaya tıklayarak bağış konumunuzu seçebilirsiniz."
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
                            İptal
                        </button>

                        <button
                            type="submit"
                            disabled={updateProfileMutation.isPending}
                            className="rounded-lg bg-primary px-5 py-3 text-primary-foreground disabled:opacity-50"
                        >
                            {updateProfileMutation.isPending
                                ? "Kaydediliyor..."
                                : "Değişiklikleri Kaydet"}
                        </button>
                    </form>
                )}
            </section>
            <section className="rounded-lg border p-5">
                <h2 className="text-xl font-semibold">Müsaitlik Durumum</h2>

                <p className="mt-3">
                    Durum:{" "}
                    {data.user.donor?.isAvailable ? "Müsaitim" : "Müsait değilim"}
                </p>

                <button
                    type="button"
                    disabled={availabilityMutation.isPending || !data.user.donor}
                    onClick={() =>
                        availabilityMutation.mutate(!data.user.donor!.isAvailable)
                    }
                    className="mt-4 rounded-lg bg-primary px-4 py-3 text-primary-foreground disabled:opacity-50"
                >
                    {availabilityMutation.isPending
                        ? "Güncelleniyor..."
                        : data.user.donor?.isAvailable
                            ? "Müsait Değilim"
                            : "Müsaitim"}
                </button>

                {availabilityMutation.isError && (
                    <p role="alert" className="mt-2 text-sm text-destructive">
                        {getApiErrorMessage(availabilityMutation.error)}
                    </p>
                )}
            </section>
            <section id="incoming" aria-label="Gelen talepler" className="space-y-4">
                <h2 className="text-xl font-semibold">Gelen Talepler</h2>

                {matchesLoading ? (
                    <p>Gelen talepler yükleniyor...</p>
                ) : matchesError ? (
                    <p role="alert" className="text-destructive">
                        Gelen talepler yüklenirken bir hata oluştu.
                    </p>
                ) : !matchesData?.matches.length ? (
                    <p className="text-muted-foreground">
                        Şu anda sizinle eşleşen bir kan talebi bulunmuyor.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {matchesData.matches.map((match) => (
                            <article
                                key={match.id}
                                className="rounded-lg border p-5"
                            >
                                <h3 className="text-lg font-semibold">
                                    {match.request.hospitalName}
                                </h3>

                                <p>
                                    Kan Grubu:{" "}
                                    {BLOOD_TYPE_LABELS[match.request.patientBloodType]}
                                </p>

                                <p>
                                    İhtiyaç: {match.request.unitsNeeded} ünite
                                </p>

                                <p>
                                    Aciliyet: {match.request.urgency}
                                </p>

                                <p>
                                    Mesafe: {match.distanceKm.toFixed(1)} km
                                </p>

                                <p>
                                    Eşleşme Durumu: {match.status}
                                </p>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
