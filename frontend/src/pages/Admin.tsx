import { useSearchParams } from "react-router";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminRequests from "@/pages/admin/AdminRequests";
import AdminUsers from "@/pages/admin/AdminUsers";

// Admin paneli (F11). Seçili sekme adreste tutulur (?tab=users); sayfa yenilenince kaybolmaz
// ve bağlantı paylaşılabilir.
const TABS = [
  { id: "overview", label: "Özet", Content: AdminOverview },
  { id: "users", label: "Kullanıcılar", Content: AdminUsers },
  { id: "requests", label: "Talepler", Content: AdminRequests },
] as const;

type TabId = (typeof TABS)[number]["id"];

function findTab(id: string | null) {
  return TABS.find((tab) => tab.id === id) ?? TABS[0];
}

export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = findTab(searchParams.get("tab"));

  function selectTab(id: TabId) {
    setSearchParams(id === "overview" ? {} : { tab: id });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Yönetim Paneli</h1>

      <div role="tablist" aria-label="Yönetim paneli bölümleri" className="flex gap-2 border-b">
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
              className={`-mb-px min-h-[44px] border-b-2 px-4 text-sm font-medium ${
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section role="tabpanel" id={`panel-${activeTab.id}`} aria-labelledby={`tab-${activeTab.id}`}>
        <activeTab.Content />
      </section>
    </div>
  );
}
