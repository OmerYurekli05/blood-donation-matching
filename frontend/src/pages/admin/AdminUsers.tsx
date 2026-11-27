import { useState } from "react";
import { BLOOD_TYPE_LABELS, ROLE_LABELS, ROLES, type Role } from "@bdm/shared";
import { useAdminUsers } from "@/api/admin";
import Pagination from "@/components/admin/Pagination";
import QueryState from "@/components/admin/QueryState";
import { formatDate } from "@/components/admin/format";

// "Kullanıcılar" sekmesi: rol süzgeçli, sayfalı kullanıcı tablosu (GET /api/admin/users).
export default function AdminUsers() {
  const [role, setRole] = useState<Role | undefined>(undefined);
  const [page, setPage] = useState(1);
  const { data, isPending, error, refetch } = useAdminUsers({ role, page });

  function changeRole(value: string) {
    setRole(value === "" ? undefined : (value as Role));
    setPage(1); // Süzgeç değişince ilk sayfadan başla
  }

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        Rol:
        <select
          value={role ?? ""}
          onChange={(event) => changeRole(event.target.value)}
          className="min-h-[44px] rounded-lg border border-border bg-background px-3"
        >
          <option value="">Tümü</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>

      {!data ? (
        <QueryState
          isPending={isPending}
          error={error}
          loadingText="Kullanıcılar yükleniyor..."
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2">Ad</th>
                  <th className="px-3 py-2">E-posta</th>
                  <th className="px-3 py-2">Rol</th>
                  <th className="px-3 py-2">Kan grubu</th>
                  <th className="px-3 py-2">Müsait</th>
                  <th className="px-3 py-2">Kayıt</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{user.name}</td>
                    <td className="px-3 py-2">{user.email}</td>
                    <td className="px-3 py-2">{ROLE_LABELS[user.role]}</td>
                    <td className="px-3 py-2">
                      {user.donor ? BLOOD_TYPE_LABELS[user.donor.bloodType] : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {user.donor ? (user.donor.isAvailable ? "Evet" : "Hayır") : "—"}
                    </td>
                    <td className="px-3 py-2">{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="p-4 text-muted-foreground">Bu süzgece uyan kullanıcı yok.</p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
