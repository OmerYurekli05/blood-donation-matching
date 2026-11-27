import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminRequestDto,
  AdminRequestsQuery,
  AdminStatsDto,
  AdminUserDto,
  AdminUsersQuery,
  PaginatedResponse,
} from "@bdm/shared";
import { apiClient } from "@/api/client";

// Admin paneli (F11) istekleri. Uç noktalar: docs/API.md → "Admin uçları (B13)".

// Sorgu anahtarları tek yerde: silme sonrası hangi verinin yenileneceği buradan okunur.
export const adminKeys = {
  all: ["admin"] as const,
  stats: () => [...adminKeys.all, "stats"] as const,
  users: (query: Partial<AdminUsersQuery>) => [...adminKeys.all, "users", query] as const,
  requests: (query: Partial<AdminRequestsQuery>) => [...adminKeys.all, "requests", query] as const,
};

export function useAdminStats() {
  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: async () => (await apiClient.get<AdminStatsDto>("/admin/stats")).data,
  });
}

// Sayfa ya da süzgeç değişirken eski liste ekranda kalır (placeholderData); tablo zıplamaz.
export function useAdminUsers(query: Partial<AdminUsersQuery>) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: async () =>
      (await apiClient.get<PaginatedResponse<AdminUserDto>>("/admin/users", { params: query }))
        .data,
    placeholderData: keepPreviousData,
  });
}

export function useAdminRequests(query: Partial<AdminRequestsQuery>) {
  return useQuery({
    queryKey: adminKeys.requests(query),
    queryFn: async () =>
      (
        await apiClient.get<PaginatedResponse<AdminRequestDto>>("/admin/requests", {
          params: query,
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

// Talep silinince talep listesi ve istatistikler değişir; admin altındaki bütün veriler yenilenir.
export function useDeleteRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/admin/requests/${encodeURIComponent(id)}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.all }),
  });
}
