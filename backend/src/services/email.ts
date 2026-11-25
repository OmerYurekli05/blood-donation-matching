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

let cachedTransporter: Transporter | null = null;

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
 * Nodemailer taşıyıcısını (transporter) oluşturur veya önbellekten döner.
 * Ortam değişkenlerinde (env.ts) SMTP_USER ve SMTP_PASS tanımlıysa o sunucuyu kullanır;
 * tanımlı değilse geliştirme için otomatik olarak Ethereal test hesabı oluşturur.
 */
export async function getTransporter(forceNew = false): Promise<Transporter> {
  if (cachedTransporter && !forceNew) {
    return cachedTransporter;
  }

  if (env.SMTP_USER && env.SMTP_PASS) {
    const port = env.SMTP_PORT || 587;
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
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
  const from = env.SMTP_FROM || '"Kan Bağışı Sistemi" <noreply@kanbagisi.local>';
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

  const previewUrl = nodemailer.getTestMessageUrl(info);

  return {
    messageId: info.messageId,
    previewUrl,
    accepted: (info.accepted as string[]) || [],
    rejected: (info.rejected as string[]) || [],
  };
}
