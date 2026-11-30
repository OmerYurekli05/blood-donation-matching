import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ROLES, type Role } from "@bdm/shared";
import { useAdminUsers } from "@/api/admin";
import Pagination from "@/components/admin/Pagination";
import QueryState from "@/components/admin/QueryState";
import { formatDate } from "@/components/admin/format";

// "Kullanıcılar" sekmesi: rol süzgeçli, sayfalı kullanıcı tablosu (GET /api/admin/users).
export default function AdminUsers() {
  const { t } = useTranslation();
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
        {t("admin.roleFilter")}
        <select
          value={role ?? ""}
          onChange={(event) => changeRole(event.target.value)}
          className="min-h-[44px] rounded-lg border border-border bg-background px-3"
        >
          <option value="">{t("admin.all")}</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`enums.role.${r}`)}
            </option>
          ))}
        </select>
      </label>

      {!data ? (
        <QueryState
          isPending={isPending}
          error={error}
          loadingText={t("admin.usersLoading")}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2">{t("admin.name")}</th>
                  <th className="px-3 py-2">{t("admin.email")}</th>
                  <th className="px-3 py-2">{t("admin.role")}</th>
                  <th className="px-3 py-2">{t("admin.bloodType")}</th>
                  <th className="px-3 py-2">{t("admin.available")}</th>
                  <th className="px-3 py-2">{t("admin.registered")}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{user.name}</td>
                    <td className="px-3 py-2">{user.email}</td>
                    <td className="px-3 py-2">{t(`enums.role.${user.role}`)}</td>
                    <td className="px-3 py-2">
                      {user.donor ? t(`enums.bloodType.${user.donor.bloodType}`) : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {user.donor ? t(user.donor.isAvailable ? "admin.yes" : "admin.no") : "—"}
                    </td>
                    <td className="px-3 py-2">{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="p-4 text-muted-foreground">{t("admin.usersEmpty")}</p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
