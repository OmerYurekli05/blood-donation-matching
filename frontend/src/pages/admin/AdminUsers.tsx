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
      <label className="ui-panel flex flex-wrap items-center gap-3 p-3 text-sm font-medium">
        {t("admin.roleFilter")}
        <select
          value={role ?? ""}
          onChange={(event) => changeRole(event.target.value)}
          className="ui-field max-w-full"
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
          <div
            className="ui-panel admin-table max-w-full overflow-x-auto"
            role="region"
            aria-label={t("admin.users")}
            tabIndex={0}
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th>{t("admin.name")}</th>
                  <th>{t("admin.email")}</th>
                  <th>{t("admin.role")}</th>
                  <th>{t("admin.bloodType")}</th>
                  <th>{t("admin.available")}</th>
                  <th>{t("admin.registered")}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-t border-border">
                    <td className="max-w-48 font-medium wrap-anywhere">{user.name}</td>
                    <td className="max-w-64 wrap-anywhere">{user.email}</td>
                    <td>{t(`enums.role.${user.role}`)}</td>
                    <td>{user.donor ? t(`enums.bloodType.${user.donor.bloodType}`) : "—"}</td>
                    <td>
                      {user.donor ? t(user.donor.isAvailable ? "admin.yes" : "admin.no") : "—"}
                    </td>
                    <td>{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.items.length === 0 && (
              <p className="px-5 py-8 text-center text-muted-foreground">{t("admin.usersEmpty")}</p>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
