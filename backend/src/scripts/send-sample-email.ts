import { z } from "zod";
import { env } from "../config/env.ts";
import type { EmergencyEmailPayload } from "../services/email.ts";
import { resolveSenderAddress, sendEmergencyRequestEmail } from "../services/email.ts";

function parseRecipientArg(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--to") {
      const value = argv[i + 1]?.trim();
      if (!value || value.startsWith("--")) {
        throw new Error(
          "--to parametresi için bir e-posta adresi belirtmelisiniz (örn. --to alici@ornek.com).",
        );
      }
      return value;
    }
    if (arg.startsWith("--to=")) {
      const value = arg.slice("--to=".length).trim();
      if (!value) {
        throw new Error(
          "--to parametresi için bir e-posta adresi belirtmelisiniz (örn. --to=alici@ornek.com).",
        );
      }
      return value;
    }
  }
  return undefined;
}

async function main() {
  let cliRecipient: string | undefined;
  try {
    cliRecipient = parseRecipientArg(process.argv.slice(2));
    if (cliRecipient) {
      const validated = z.email().safeParse(cliRecipient);
      if (!validated.success) {
        throw new Error(`Geçersiz e-posta adresi: "${cliRecipient}"`);
      }
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error("Kullanım: npm run email:demo -w @bdm/backend -- --to <eposta@ornek.com>");
    process.exit(1);
  }

  const smtpUser = env.SMTP_USER?.trim();
  const smtpPass = env.SMTP_PASS?.trim();
  const isRealSmtp = Boolean(smtpUser && smtpPass);

  console.log("==================================================");
  console.log("   KAN BAĞIŞI EŞLEŞTİRME SİSTEMİ - E-POSTA DEMO");
  console.log(`   ${isRealSmtp ? "SMTP" : "Ethereal"} Acil Kan Talebi E-posta Gönderimi`);
  console.log("==================================================\n");

  if (isRealSmtp) {
    console.log(
      `[Bilgi] .env içindeki SMTP sunucusu kullanılıyor (${env.SMTP_HOST?.trim() || "smtp.gmail.com"}:${env.SMTP_PORT || 587}, Gönderen: ${resolveSenderAddress()}).\n`,
    );
  } else {
    console.log(
      "[Bilgi] SMTP_USER ve SMTP_PASS tanımlı değil; test için Ethereal sanal posta kutusu kullanılıyor.\n",
    );
  }

  const recipient =
    cliRecipient ?? (isRealSmtp && smtpUser ? smtpUser : "gonullu.bagisci@ethereal.email");

  const samplePayload: EmergencyEmailPayload = {
    to: recipient,
    donorName: "Mehmet Demir",
    patientBloodType: "B_POS",
    unitsNeeded: 3,
    hospitalName: "Adana Şehir Eğitim ve Araştırma Hastanesi",
    urgency: "critical",
    distanceKm: 3.4,
  };

  console.log("Gönderim Detayları:");
  console.log(`- Alıcı: ${samplePayload.to} (${samplePayload.donorName})`);
  console.log(
    `- Kan Grubu: ${samplePayload.patientBloodType} (${samplePayload.unitsNeeded} Ünite)`,
  );
  console.log(`- Hastane: ${samplePayload.hospitalName}`);
  console.log(`- Aciliyet: ${samplePayload.urgency.toUpperCase()}`);
  console.log(`- Mesafe: ~${samplePayload.distanceKm} km\n`);

  console.log(
    isRealSmtp
      ? "E-posta gönderiliyor (SMTP sunucusuna bağlanılıyor)..."
      : "E-posta gönderiliyor (Ethereal test hesabı oluşturuluyor)...",
  );

  try {
    const result = await sendEmergencyRequestEmail(samplePayload);

    console.log("\nE-posta başarıyla iletildi!");
    console.log(`- Mesaj ID: ${result.messageId}`);

    if (result.previewUrl) {
      console.log("\n--------------------------------------------------");
      console.log("ETHEREAL ÖNİZLEME BAĞLANTISI:");
      console.log(`${result.previewUrl}`);
      console.log("--------------------------------------------------");
      console.log(
        "\nBu URL'yi tarayıcınızda açıp gelen e-postanın ekran görüntüsünü alabilirsiniz.\n",
      );
    } else {
      console.log("\nNot: Gerçek SMTP kullanıldığı için önizleme URL'si üretilmedi.");
    }
  } catch (error) {
    console.error("\nE-posta gönderimi sırasında hata oluştu:", error);
    process.exit(1);
  }
}

main();
