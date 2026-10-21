import { describe, expect, it, vi } from "vitest";
import type { EmergencyEmailPayload } from "../src/services/email.ts";
import {
  renderEmergencyEmailHtml,
  renderEmergencyEmailText,
  sendEmergencyRequestEmail,
} from "../src/services/email.ts";
import type { Transporter } from "nodemailer";

describe("E-posta Servisi (N1)", () => {
  const samplePayload: EmergencyEmailPayload = {
    to: "bagisci@example.com",
    donorName: "Ahmet Yılmaz",
    patientBloodType: "A_POS",
    unitsNeeded: 2,
    hospitalName: "Adana Şehir Hastanesi",
    urgency: "critical",
    distanceKm: 4.8,
  };

  describe("renderEmergencyEmailText", () => {
    it("düz metin e-posta içeriğini doğru alanlarla üretmeli", () => {
      const text = renderEmergencyEmailText(samplePayload);

      expect(text).toContain("Sayın Ahmet Yılmaz,");
      expect(text).toContain("Hasta Kan Grubu: A Rh+");
      expect(text).toContain("Gereken Ünite: 2 Ünite");
      expect(text).toContain("Hastane: Adana Şehir Hastanesi");
      expect(text).toContain("Aciliyet Derecesi: KRİTİK");
      expect(text).toContain("Mesafe: Yaklaşık 4.8 km");
    });

    it("donorName verilmediğinde genel hitap kullanmalı", () => {
      const text = renderEmergencyEmailText({
        ...samplePayload,
        donorName: undefined,
      });

      expect(text).toContain("Sayın Gönüllü Bağışçımız,");
    });
  });

  describe("renderEmergencyEmailHtml", () => {
    it("HTML şablonunu ve aciliyet rozetini doğru üretmeli", () => {
      const html = renderEmergencyEmailHtml(samplePayload);

      expect(html).toContain("<!DOCTYPE html>");
      expect(html).toContain("Ahmet Yılmaz");
      expect(html).toContain("A Rh+");
      expect(html).toContain("Adana Şehir Hastanesi");
      expect(html).toContain("KRİTİK");
      expect(html).toContain("#dc2626");
      expect(html).toContain("4.8 km");
    });

    it("yüksek aciliyet için uygun rozet rengini üretmeli", () => {
      const html = renderEmergencyEmailHtml({
        ...samplePayload,
        urgency: "high",
      });

      expect(html).toContain("YÜKSEK");
      expect(html).toContain("#ea580c");
    });
  });

  describe("sendEmergencyRequestEmail", () => {
    it("verilen transporter ile e-postayı doğru başlık ve alıcıyla göndermeli", async () => {
      const mockSendMail = vi.fn().mockResolvedValue({
        messageId: "<test-msg-id-123@kanbagisi.local>",
        accepted: ["bagisci@example.com"],
        rejected: [],
      });

      const mockTransporter = {
        sendMail: mockSendMail,
      } as unknown as Transporter;

      const result = await sendEmergencyRequestEmail(samplePayload, mockTransporter);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      const callArgs = mockSendMail.mock.calls[0][0];

      expect(callArgs.to).toBe("bagisci@example.com");
      expect(callArgs.subject).toContain(
        "[ACİL - KRİTİK] A Rh+ Kan İhtiyacı - Adana Şehir Hastanesi",
      );
      expect(callArgs.text).toContain("Hasta Kan Grubu: A Rh+");
      expect(callArgs.html).toContain("Adana Şehir Hastanesi");

      expect(result.messageId).toBe("<test-msg-id-123@kanbagisi.local>");
      expect(result.accepted).toContain("bagisci@example.com");
    });
  });
});
