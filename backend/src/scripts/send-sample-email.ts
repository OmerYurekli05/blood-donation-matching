import type { EmergencyEmailPayload } from "../services/email.ts";
import { sendEmergencyRequestEmail } from "../services/email.ts";

async function main() {
  console.log("==================================================");
  console.log("   KAN BAĞIŞI EŞLEŞTİRME SİSTEMİ - N1 DEMO");
  console.log("   Ethereal Acil Kan Talebi E-posta Gönderimi");
  console.log("==================================================\n");

  const samplePayload: EmergencyEmailPayload = {
    to: "gonullu.bagisci@ethereal.email",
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

  console.log("E-posta gönderiliyor (Ethereal test hesabı oluşturuluyor)...");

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
