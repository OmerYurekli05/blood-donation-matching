import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminRequests from "@/pages/admin/AdminRequests";
import AdminUsers from "@/pages/admin/AdminUsers";

// Admin paneli (F11). Seçili sekme adreste tutulur (?tab=users); sayfa yenilenince kaybolmaz
// ve bağlantı paylaşılabilir.
const TABS = [
  { id: "overview", Content: AdminOverview },
  { id: "users", Content: AdminUsers },
  { id: "requests", Content: AdminRequests },
] as const;

type TabId = (typeof TABS)[number]["id"];

function findTab(id: string | null) {
  return TABS.find((tab) => tab.id === id) ?? TABS[0];
}

export default function Admin() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = findTab(searchParams.get("tab"));

  function selectTab(id: TabId) {
    setSearchParams(id === "overview" ? {} : { tab: id });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
        {t("admin.title")}
      </h1>

      <div
        role="tablist"
        aria-label={t("admin.sections")}
        className="ui-panel flex flex-wrap gap-1 p-1.5 sm:w-fit"
      >
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => selectTab(tab.id)}
              className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold motion-safe:transition-colors sm:px-4 ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {t(`admin.${tab.id}`)}
            </button>
          );
        })}
      </div>

      <section
        className="min-w-0"
        role="tabpanel"
        id={`panel-${activeTab.id}`}
        aria-labelledby={`tab-${activeTab.id}`}
      >
        <activeTab.Content />
      </section>
    </div>
  );
}
