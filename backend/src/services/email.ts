import nodemailer, { type Transporter } from "nodemailer";
import type { BloodType, Urgency } from "@bdm/shared";
import { BLOOD_TYPE_LABELS, URGENCY_LABELS } from "@bdm/shared";
import { env } from "../config/env.ts";

export interface EmergencyEmailPayload {
  to: string;
  donorName?: string;
  patientBloodType: BloodType;
  unitsNeeded: number;
  hospitalName: string;
  urgency: Urgency;
  distanceKm?: number;
  requestId?: string;
  detailsUrl?: string;
  acceptUrl?: string;
  declineUrl?: string;
}

export interface SendEmailResult {
  messageId: string;
  previewUrl: string | false;
  accepted: string[];
  rejected: string[];
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface DonorAcceptedEmailPayload {
  requesterName?: string;
  donorName: string;
  donorBloodType: BloodType;
  donorPhone: string | null;
  patientBloodType: BloodType;
  hospitalName: string;
  distanceKm: number;
  roadDistanceKm: number | null;
  roadDurationMin: number | null;
}

export interface NoMatchEmailPayload {
  requesterName?: string;
  patientBloodType: BloodType;
  unitsNeeded: number;
  hospitalName: string;
  searchRadiusKm: number;
}

export interface RequestFulfilledEmailPayload {
  requesterName?: string;
  patientBloodType: BloodType;
  unitsNeeded: number;
  hospitalName: string;
  donatedCount: number;
}

const DEFAULT_DEV_FROM = '"Kan Bağışı Sistemi" <noreply@kanbagisi.local>';

let cachedTransporter: Transporter | null = null;

/**
 * Gönderen (From) adresini belirler.
 * SMTP_FROM tanımlı değilse SMTP_USER kullanılır.
 * Not: Gmail SMTP kullanıldığında From adresi SMTP_USER ile aynı hesapta/alan adında
 * olmalıdır; aksi halde Gmail gönderimi reddeder veya adresi oturum açılan hesapla değiştirir.
 */
export function resolveSenderAddress(config?: { smtpFrom?: string; smtpUser?: string }): string {
  const smtpFrom = (config ? config.smtpFrom : env.SMTP_FROM)?.trim();
  if (smtpFrom) {
    return smtpFrom;
  }

  const smtpUser = (config ? config.smtpUser : env.SMTP_USER)?.trim();
  if (smtpUser) {
    return smtpUser;
  }

  return DEFAULT_DEV_FROM;
}

/**
 * HTML enjeksiyonunu önlemek için özel HTML karakterlerini kaçırır (& < > " ').
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Gerçek SMTP taşıyıcısını oluşturur ve bağlantıyı transporter.verify() ile bir kez doğrular.
 * Doğrulama başarısız olursa açıklayıcı günlük yazar ancak uygulamayı çökertmez.
 */
export async function createVerifiedSmtpTransporter(options: {
  host: string;
  port: number;
  user: string;
  pass: string;
}): Promise<Transporter> {
  const transporter = nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: options.port === 465,
    // Port kapalıysa nodemailer varsayılan olarak ~2 dakika bekler; talep oluşturma bu kadar
    // beklemesin diye bağlantı kısa sürede hatayla biter (gönderim "failed" yazılır).
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: {
      user: options.user,
      pass: options.pass,
    },
  });

  try {
    await transporter.verify();
  } catch (error) {
    console.error(
      `[SMTP Doğrulama Hatası] ${options.host}:${options.port} sunucusuna bağlanılamadı (kullanıcı: ${options.user}). ` +
        "SMTP_HOST, SMTP_PORT, SMTP_USER ve uygulama şifresini (SMTP_PASS) kontrol edin:",
      error,
    );
  }

  return transporter;
}

/**
 * Nodemailer taşıyıcısını (transporter) oluşturur veya önbellekten döner.
 * Ortam değişkenlerinde (env.ts) SMTP_USER ve SMTP_PASS tanımlıysa o sunucuyu kullanır;
 * tanımlı değilse geliştirme için otomatik olarak Ethereal test hesabı oluşturur.
 */
export async function getTransporter(forceNew = false): Promise<Transporter> {
  if (cachedTransporter && !forceNew) {
    return cachedTransporter;
  }

  const smtpUser = env.SMTP_USER?.trim();
  const smtpPass = env.SMTP_PASS?.trim();

  if (env.EMAIL_MODE === "log") {
    // Ağa çıkmayan taşıyıcı: e-posta oluşturulur ama gönderilmez (bkz. logEmailInLogMode).
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
  } else if (smtpUser && smtpPass) {
    cachedTransporter = await createVerifiedSmtpTransporter({
      host: env.SMTP_HOST?.trim() || "smtp.gmail.com",
      port: env.SMTP_PORT || 587,
      user: smtpUser,
      pass: smtpPass,
    });
  } else {
    // Geliştirme ve test ortamı: Ethereal sahte posta kutusu
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return cachedTransporter;
}

/**
 * EMAIL_MODE=log iken gönderilmeyen e-postanın alıcısını ve konusunu sunucu günlüğüne yazar,
 * böylece yayındaki demoda hangi bildirimin üretildiği görülebilir.
 */
export function logEmailInLogMode(to: string, subject: string): void {
  if (env.EMAIL_MODE === "log") {
    console.info(`[E-posta günlük modunda, gönderilmedi] ${to}: ${subject}`);
  }
}

/**
 * Acil kan talebi e-postası için düz metin (plain text) içeriği üretir.
 */
export function renderEmergencyEmailText(payload: EmergencyEmailPayload): string {
  const bloodTypeLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const urgencyLabel = URGENCY_LABELS[payload.urgency] || payload.urgency;
  const greeting = payload.donorName ? `Sayın ${payload.donorName},` : "Sayın Gönüllü Bağışçımız,";
  const distanceInfo =
    typeof payload.distanceKm === "number"
      ? `Mesafe: Yaklaşık ${payload.distanceKm.toFixed(1)} km\n`
      : "";
  const responseLinks =
    payload.acceptUrl || payload.declineUrl
      ? `\nYanıtınız:\n${payload.acceptUrl ? `Bağış yapabilirim: ${payload.acceptUrl}\n` : ""}${payload.declineUrl ? `Bu sefer yapamam: ${payload.declineUrl}\n` : ""}`
      : "";

  return `
ACİL KAN BAĞIŞI TALEBİ

${greeting}

Bulunduğunuz bölgede acil kan ihtiyacı bulunmaktadır. Kan grubunuz taleple uyumludur.

Talep Detayları:
----------------------------------------
Hasta Kan Grubu: ${bloodTypeLabel}
Gereken Ünite: ${payload.unitsNeeded} Ünite
Hastane: ${payload.hospitalName}
Aciliyet Derecesi: ${urgencyLabel.toLocaleUpperCase("tr-TR")}
${distanceInfo}----------------------------------------
${responseLinks}
Lütfen en kısa sürede hastaneye veya ilgili kan merkezine başvurarak bağışta bulunmayı değerlendirin.
Bir hayat kurtarmak sizin elinizde.

Kan Bağışı Eşleştirme Sistemi
`.trim();
}

/**
 * Acil kan talebi e-postası için HTML içeriği üretir.
 * XSS ve HTML injection riskini önlemek için kullanıcı girdileri kaçırılır.
 */
export function renderEmergencyEmailHtml(payload: EmergencyEmailPayload): string {
  const bloodTypeLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const urgencyLabel = URGENCY_LABELS[payload.urgency] || payload.urgency;
  const safeHospitalName = escapeHtml(payload.hospitalName);
  const safeDonorName = payload.donorName ? escapeHtml(payload.donorName) : undefined;

  const greeting = safeDonorName
    ? `Sayın <strong>${safeDonorName}</strong>,`
    : "Sayın Gönüllü Bağışçımız,";

  const urgencyBgColor =
    payload.urgency === "critical" ? "#dc2626" : payload.urgency === "high" ? "#ea580c" : "#2563eb";

  const distanceHtml =
    typeof payload.distanceKm === "number"
      ? `<p style="margin: 6px 0; color: #475569;">📍 <strong>Mesafe:</strong> Yaklaşık ${payload.distanceKm.toFixed(1)} km</p>`
      : "";

  const safeAcceptUrl = payload.acceptUrl ? escapeHtml(payload.acceptUrl) : undefined;
  const safeDeclineUrl = payload.declineUrl ? escapeHtml(payload.declineUrl) : undefined;
  const responseButtonsHtml =
    safeAcceptUrl || safeDeclineUrl
      ? `
      <!-- Yanıt Butonları (N4+N5) -->
      <div style="text-align: center; margin: 24px 0;">
        <p style="font-size: 14px; color: #334155; margin: 0 0 14px; font-weight: 600;">
          Müsaitlik durumunuzu tek tıkla bildirin:
        </p>
        <div>
          ${
            safeAcceptUrl
              ? `<a href="${safeAcceptUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; padding: 12px 24px; border-radius: 8px; margin: 6px;">Bağış yapabilirim</a>`
              : ""
          }
          ${
            safeDeclineUrl
              ? `<a href="${safeDeclineUrl}" style="display: inline-block; background-color: #64748b; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 15px; padding: 12px 24px; border-radius: 8px; margin: 6px;">Bu sefer yapamam</a>`
              : ""
          }
        </div>
      </div>`
      : "";

  return `
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <title>Acil Kan Bağışı Çağrısı</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
    <!-- Başlık / Banner -->
    <div style="background: #dc2626; padding: 24px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">🚨 ACİL KAN ÇAĞRISI</h1>
      <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.95;">Yakınınızdaki bir hastada acil kan ihtiyacı bulunmaktadır</p>
    </div>

    <!-- İçerik -->
    <div style="padding: 28px 24px;">
      <p style="margin: 0 0 16px; font-size: 16px;">${greeting}</p>
      <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #334155;">
        Kan grubunuz ve konumunuz sistemimizdeki acil taleple eşleşmiştir. Müsait durumdaysanız bağışınız bir hayat kurtarabilir.
      </p>

      <!-- Detay Kartı -->
      <div style="background-color: #f1f5f9; border-left: 4px solid #dc2626; border-radius: 6px; padding: 18px; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <span style="font-size: 13px; font-weight: 600; text-transform: uppercase; color: #64748b;">Talep Bilgileri</span>
          <span style="background-color: ${urgencyBgColor}; color: #ffffff; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700;">
            ${urgencyLabel.toLocaleUpperCase("tr-TR")}
          </span>
        </div>
        <p style="margin: 6px 0; font-size: 18px; color: #0f172a;">
          🩸 <strong>Gereken Kan:</strong> <span style="color: #dc2626; font-weight: 800;">${bloodTypeLabel}</span> (${payload.unitsNeeded} Ünite)
        </p>
        <p style="margin: 6px 0; color: #334155;">
          🏥 <strong>Hastane:</strong> ${safeHospitalName}
        </p>
        ${distanceHtml}
      </div>
${responseButtonsHtml}
      <div style="text-align: center; margin: 30px 0 10px;">
        <p style="font-size: 14px; color: #64748b; margin-bottom: 16px;">
          Lütfen hastane ile iletişime geçin veya en yakın kan merkezine başvurun.
        </p>
      </div>
    </div>

    <!-- Alt Bilgi -->
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8;">
      Bu bildirim Kan Bağışı Eşleştirme Sistemi tarafından otomatik olarak üretilmiştir.<br>
      © 2026 Kan Bağışı Eşleştirme Platformu
    </div>
  </div>
</body>
</html>
`.trim();
}

/**
 * Acil kan talebi e-postasını gönderir.
 * Geliştirme ortamında (Ethereal kullanıldığında) web önizleme URL'si üretir.
 */
export async function sendEmergencyRequestEmail(
  payload: EmergencyEmailPayload,
  customTransporter?: Transporter,
): Promise<SendEmailResult> {
  const bloodTypeLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const urgencyLabel = URGENCY_LABELS[payload.urgency] || payload.urgency;

  const transporter = customTransporter || (await getTransporter());
  const from = resolveSenderAddress();
  const subject = `[ACİL - ${urgencyLabel.toLocaleUpperCase("tr-TR")}] ${bloodTypeLabel} Kan İhtiyacı - ${payload.hospitalName}`;

  const text = renderEmergencyEmailText(payload);
  const html = renderEmergencyEmailHtml(payload);

  const info = await transporter.sendMail({
    from,
    to: payload.to,
    subject,
    text,
    html,
  });
  logEmailInLogMode(payload.to, subject);

  const previewUrl = nodemailer.getTestMessageUrl(info);

  return {
    messageId: info.messageId,
    previewUrl,
    accepted: (info.accepted as string[]) || [],
    rejected: (info.rejected as string[]) || [],
  };
}

function renderEmailShell(options: {
  title: string;
  bannerBg: string;
  bannerHeading: string;
  bannerSubheading: string;
  bodyHtml: string;
}): string {
  return `
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(options.title)}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
    <div style="background: ${options.bannerBg}; padding: 24px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.4px;">${options.bannerHeading}</h1>
      <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.95;">${options.bannerSubheading}</p>
    </div>
    <div style="padding: 28px 24px;">
      ${options.bodyHtml}
    </div>
    <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8;">
      Bu bildirim Kan Bağışı Eşleştirme Sistemi tarafından otomatik olarak üretilmiştir.<br>
      © 2026 Kan Bağışı Eşleştirme Platformu
    </div>
  </div>
</body>
</html>
`.trim();
}

/**
 * Bir bağışçı kan talebini kabul ettiğinde talep edene gönderilecek e-posta şablonu (N8).
 * Gizlilik kuralı gereği bağışçının telefonu yalnızca kabulden sonra bu e-postada paylaşılır.
 */
export function renderDonorAcceptedEmail(payload: DonorAcceptedEmailPayload): RenderedEmail {
  const donorBloodLabel = BLOOD_TYPE_LABELS[payload.donorBloodType] || payload.donorBloodType;
  const patientBloodLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const phoneText = payload.donorPhone ? payload.donorPhone : "telefon paylaşılmamış";

  const hasRoadDistance = typeof payload.roadDistanceKm === "number";
  const distanceText = hasRoadDistance
    ? `${payload.roadDistanceKm!.toFixed(1)} km${typeof payload.roadDurationMin === "number" ? ` (yaklaşık ${payload.roadDurationMin} dk)` : ""}`
    : `${payload.distanceKm.toFixed(1)} km (kuş uçuşu)`;

  const subject = `[BAĞIŞÇI KABUL ETTİ] ${payload.hospitalName} - ${patientBloodLabel}`;

  const textGreeting = payload.requesterName ? `Sayın ${payload.requesterName},` : "Merhaba,";
  const text = `
BAĞIŞÇI TALEBİNİZİ KABUL ETTİ

${textGreeting}

${payload.hospitalName} (${patientBloodLabel}) için açtığınız acil kan talebini bir gönüllü bağışçı kabul etti.

Bağışçı Bilgileri:
----------------------------------------
Ad Soyad: ${payload.donorName}
Kan Grubu: ${donorBloodLabel}
Mesafe: ${distanceText}
Telefon: ${phoneText}
----------------------------------------

Bağışçı ile doğrudan iletişime geçerek bağış sürecini koordine edebilirsiniz.

Kan Bağışı Eşleştirme Sistemi
`.trim();

  const safeRequesterName = payload.requesterName ? escapeHtml(payload.requesterName) : undefined;
  const safeDonorName = escapeHtml(payload.donorName);
  const safeHospitalName = escapeHtml(payload.hospitalName);
  const safePhone = escapeHtml(phoneText);
  const htmlGreeting = safeRequesterName
    ? `Sayın <strong>${safeRequesterName}</strong>,`
    : "Merhaba,";

  const html = renderEmailShell({
    title: "Bağışçı Talebinizi Kabul Etti",
    bannerBg: "#16a34a",
    bannerHeading: "✅ BAĞIŞÇI KABUL ETTİ",
    bannerSubheading: "Acil kan talebiniz için gönüllü bir bağışçı bulundu",
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 16px;">${htmlGreeting}</p>
      <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #334155;">
        <strong>${safeHospitalName}</strong> (${patientBloodLabel}) için açtığınız kan talebini bir gönüllü bağışçı kabul etti.
      </p>
      <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; border-radius: 6px; padding: 18px; margin-bottom: 20px;">
        <p style="margin: 6px 0; color: #0f172a;">👤 <strong>Bağışçı:</strong> ${safeDonorName}</p>
        <p style="margin: 6px 0; color: #0f172a;">🩸 <strong>Kan Grubu:</strong> <span style="color: #dc2626; font-weight: 700;">${donorBloodLabel}</span></p>
        <p style="margin: 6px 0; color: #334155;">📍 <strong>Mesafe:</strong> ${escapeHtml(distanceText)}</p>
        <p style="margin: 6px 0; color: #0f172a;">📞 <strong>Telefon:</strong> ${safePhone}</p>
      </div>
      <p style="margin: 0; font-size: 14px; color: #475569;">
        Bağışçı ile iletişime geçerek hastane sürecini hızlandırabilirsiniz.
      </p>
    `,
  });

  return { subject, html, text };
}

/**
 * Talep oluşturulduğunda 50 km içinde hiç uyumlu bağışçı bulunamadığında gönderilen e-posta şablonu (N8).
 */
export function renderNoMatchEmail(payload: NoMatchEmailPayload): RenderedEmail {
  const bloodLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const subject = `[EŞLEŞME BULUNAMADI] ${payload.hospitalName} - ${bloodLabel}`;

  const textGreeting = payload.requesterName ? `Sayın ${payload.requesterName},` : "Merhaba,";
  const text = `
UYUMLU BAĞIŞÇI BULUNAMADI

${textGreeting}

${payload.hospitalName} için oluşturduğunuz ${payload.unitsNeeded} ünite ${bloodLabel} kan talebinizde ${payload.searchRadiusKm} km yarıçap içinde şu an müsait ve uyumlu gönüllü bağışçı bulunamadı.

Acil durumlarda zaman kaybetmeden en yakın Türk Kızılay kan merkezine başvurmanız önerilir.
Bölgenizde yeni bir uygun bağışçı kaydolduğunda veya müsait hâle geldiğinde sistem otomatik olarak eşleştirmeye devam edecektir.

Kan Bağışı Eşleştirme Sistemi
`.trim();

  const safeRequesterName = payload.requesterName ? escapeHtml(payload.requesterName) : undefined;
  const safeHospitalName = escapeHtml(payload.hospitalName);
  const htmlGreeting = safeRequesterName
    ? `Sayın <strong>${safeRequesterName}</strong>,`
    : "Merhaba,";

  const html = renderEmailShell({
    title: "Uyumlu Bağışçı Bulunamadı",
    bannerBg: "#d97706",
    bannerHeading: "⚠️ EŞLEŞME BULUNAMADI",
    bannerSubheading: `${payload.searchRadiusKm} km yarıçap içinde uygun bağışçı bulunamadı`,
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 16px;">${htmlGreeting}</p>
      <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
        <strong>${safeHospitalName}</strong> için oluşturduğunuz <strong>${payload.unitsNeeded} ünite ${bloodLabel}</strong> kan talebinizde <strong>${payload.searchRadiusKm} km</strong> arama yarıçapı içinde şu an müsait ve uyumlu bağışçı bulunamadı.
      </p>
      <div style="background-color: #fffbeb; border-left: 4px solid #d97706; border-radius: 6px; padding: 18px; margin-bottom: 20px;">
        <p style="margin: 0; font-size: 15px; color: #78350f;">
          🏥 <strong>Öneri:</strong> Acil ihtiyaç için vakit kaybetmeden en yakın <strong>Türk Kızılay kan merkezine</strong> başvurmanız önerilir.
        </p>
      </div>
      <p style="margin: 0; font-size: 14px; color: #475569;">
        Talebiniz açık kaldığı sürece bölgenizde yeni veya yeniden müsait olan uyumlu bağışçılar otomatik olarak eşleştirilecektir.
      </p>
    `,
  });

  return { subject, html, text };
}

/**
 * Talep karşılandığında (fulfilled) talep edene gönderilecek özet e-posta şablonu (N8).
 */
export function renderRequestFulfilledEmail(payload: RequestFulfilledEmailPayload): RenderedEmail {
  const bloodLabel = BLOOD_TYPE_LABELS[payload.patientBloodType] || payload.patientBloodType;
  const subject = `[TALEP KARŞILANDI] ${payload.hospitalName} - ${bloodLabel}`;

  const textGreeting = payload.requesterName ? `Sayın ${payload.requesterName},` : "Merhaba,";
  const text = `
KAN TALEBİNİZ KARŞILANDI

${textGreeting}

${payload.hospitalName} için oluşturduğunuz kan talebi başarıyla karşılandı ve kapatıldı.

Talep Özeti:
----------------------------------------
Hastane: ${payload.hospitalName}
Kan Grubu: ${bloodLabel}
Gereken Ünite: ${payload.unitsNeeded} Ünite
Tamamlanan Bağış: ${payload.donatedCount}
Durum: Karşılandı
----------------------------------------

Acil şifalar dileriz.

Kan Bağışı Eşleştirme Sistemi
`.trim();

  const safeRequesterName = payload.requesterName ? escapeHtml(payload.requesterName) : undefined;
  const safeHospitalName = escapeHtml(payload.hospitalName);
  const htmlGreeting = safeRequesterName
    ? `Sayın <strong>${safeRequesterName}</strong>,`
    : "Merhaba,";

  const html = renderEmailShell({
    title: "Kan Talebiniz Karşılandı",
    bannerBg: "#0284c7",
    bannerHeading: "🎉 TALEP KARŞILANDI",
    bannerSubheading: "Acil kan talebiniz tamamlandı ve kapatıldı",
    bodyHtml: `
      <p style="margin: 0 0 16px; font-size: 16px;">${htmlGreeting}</p>
      <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #334155;">
        <strong>${safeHospitalName}</strong> için oluşturduğunuz kan talebi karşılandı olarak işaretlendi.
      </p>
      <div style="background-color: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 6px; padding: 18px; margin-bottom: 20px;">
        <p style="margin: 6px 0; color: #0f172a;">🏥 <strong>Hastane:</strong> ${safeHospitalName}</p>
        <p style="margin: 6px 0; color: #0f172a;">🩸 <strong>Kan Grubu:</strong> ${bloodLabel} (${payload.unitsNeeded} Ünite)</p>
        <p style="margin: 6px 0; color: #334155;">✅ <strong>Tamamlanan Bağış:</strong> ${payload.donatedCount}</p>
      </div>
      <p style="margin: 0; font-size: 14px; color: #475569;">
        Geçmiş olsun, acil şifalar dileriz.
      </p>
    `,
  });

  return { subject, html, text };
}
