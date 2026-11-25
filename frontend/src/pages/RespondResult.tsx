import { Link, useSearchParams } from "react-router";
import type { MatchResponseResult } from "@bdm/shared";

interface ResultContent {
  title: string;
  description: string;
  badge: string;
  badgeClass: string;
  borderClass: string;
}

const RESULT_CONTENT: Record<MatchResponseResult, ResultContent> = {
  accepted: {
    badge: "Kabul edildi",
    badgeClass: "bg-emerald-100 text-emerald-800",
    borderClass: "border-emerald-200",
    title: "Katılımınız için teşekkürler!",
    description: "Kan bağışı talebini kabul ettiniz. Desteğiniz bir hastanın hayatına umut olacak.",
  },
  declined: {
    badge: "Yanıt kaydedildi",
    badgeClass: "bg-slate-100 text-slate-700",
    borderClass: "border-slate-200",
    title: "Yanıtınız kaydedildi",
    description:
      "Bu sefer müsait olmadığınız kaydedildi. Bilgilendirdiğiniz için teşekkür ederiz; bir sonraki çağrıda görüşmek üzere.",
  },
  already: {
    badge: "Daha önce yanıtlandı",
    badgeClass: "bg-amber-100 text-amber-800",
    borderClass: "border-amber-200",
    title: "Bu talebe zaten yanıt verdiniz",
    description: "Bu eşleşme için daha önce yanıtınız alınmıştı. Mevcut durumunuz değiştirilmedi.",
  },
  expired: {
    badge: "Süresi doldu",
    badgeClass: "bg-orange-100 text-orange-800",
    borderClass: "border-orange-200",
    title: "Bu talep artık geçerli değil",
    description:
      "Talebin süresi dolmuş, talep kapatılmış ya da yanıt bağlantısının geçerliliği sona ermiş olabilir.",
  },
  invalid: {
    badge: "Geçersiz bağlantı",
    badgeClass: "bg-red-100 text-red-800",
    borderClass: "border-red-200",
    title: "Geçersiz bağlantı",
    description:
      "Yanıt bağlantısı hatalı veya eksik görünüyor. Lütfen e-postadaki bağlantıyı tekrar kontrol edin.",
  },
};

function parseResult(raw: string | null): MatchResponseResult {
  if (
    raw === "accepted" ||
    raw === "declined" ||
    raw === "already" ||
    raw === "expired" ||
    raw === "invalid"
  ) {
    return raw;
  }
  return "invalid";
}

export default function RespondResult() {
  const [searchParams] = useSearchParams();
  const result = parseResult(searchParams.get("result"));
  const hospital = searchParams.get("hospital")?.trim() || null;
  const content = RESULT_CONTENT[result];

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <div
        className={`rounded-xl border ${content.borderClass} bg-white p-6 shadow-sm sm:p-8`}
        role="status"
      >
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${content.badgeClass}`}
        >
          {content.badge}
        </span>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{content.title}</h1>
        <p className="mt-2 text-base leading-relaxed text-slate-600">{content.description}</p>

        {result === "accepted" && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            {hospital
              ? `Hastane: ${hospital}, lütfen kimliğinizle başvurun.`
              : "Lütfen ilgili hastaneye kimliğinizle başvurun."}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Ana sayfaya dön
          </Link>
          <Link
            to="/donor"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Bağışçı paneli
          </Link>
        </div>
      </div>
    </main>
  );
}
