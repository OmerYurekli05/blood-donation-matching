import { describe, expect, it, vi } from "vitest";
import type { EmergencyEmailPayload } from "../src/services/email.ts";
import {
  escapeHtml,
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

  describe("escapeHtml", () => {
    it("HTML özel karakterlerini (& < > \" ') güvenli HTML varlıklarına dönüştürmeli", () => {
      const raw = `<script>alert("XSS & 'saldiri'");</script>`;
      const escaped = escapeHtml(raw);

      expect(escaped).toBe(
        "&lt;script&gt;alert(&quot;XSS &amp; &#39;saldiri&#39;&quot;);&lt;/script&gt;",
      );
    });
  });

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

    it("acceptUrl ve declineUrl verildiğinde düz metinde yanıt linklerini içermeli (N4)", () => {
      const text = renderEmergencyEmailText({
        ...samplePayload,
        acceptUrl: "http://localhost:5173/api/matches/respond?token=abc&answer=accept",
        declineUrl: "http://localhost:5173/api/matches/respond?token=abc&answer=decline",
      });

      expect(text).toContain(
        "Bağış yapabilirim: http://localhost:5173/api/matches/respond?token=abc&answer=accept",
      );
      expect(text).toContain(
        "Bu sefer yapamam: http://localhost:5173/api/matches/respond?token=abc&answer=decline",
      );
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

    it("hastane ve bağışçı adındaki özel karakterleri kaçırmalı (HTML enjeksiyonu koruması)", () => {
      const maliciousPayload: EmergencyEmailPayload = {
        to: "bagisci@example.com",
        donorName: '<img src=x onerror=alert("donor")>',
        patientBloodType: "O_NEG",
        unitsNeeded: 1,
        hospitalName: 'Adana & "Özel" <Sağlık> Hastanesi',
        urgency: "critical",
      };

      const html = renderEmergencyEmailHtml(maliciousPayload);

      // Ham HTML etiketleri bulunmamalı
      expect(html).not.toContain('<img src=x onerror=alert("donor")>');
      expect(html).not.toContain("<Sağlık>");
      expect(html).not.toContain('Adana & "Özel"');

      // Kaçırılmış güvenli varlıklar bulunmalı
      expect(html).toContain("&lt;img src=x onerror=alert(&quot;donor&quot;)&gt;");
      expect(html).toContain("Adana &amp; &quot;Özel&quot; &lt;Sağlık&gt; Hastanesi");
    });

    it("acceptUrl ve declineUrl verildiğinde HTML içinde iki belirgin buton ve kaçırılmış URL içermeli (N4)", () => {
      const html = renderEmergencyEmailHtml({
        ...samplePayload,
        acceptUrl: "http://localhost:5173/api/matches/respond?token=tok1&answer=accept",
        declineUrl: "http://localhost:5173/api/matches/respond?token=tok1&answer=decline",
      });

      expect(html).toContain("Bağış yapabilirim");
      expect(html).toContain("Bu sefer yapamam");
      expect(html).toContain("#16a34a");
      expect(html).toContain("#64748b");
      expect(html).toContain(
        'href="http://localhost:5173/api/matches/respond?token=tok1&amp;answer=accept"',
      );
      expect(html).toContain(
        'href="http://localhost:5173/api/matches/respond?token=tok1&amp;answer=decline"',
      );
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
      expect(callArgs.from).toBeDefined();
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
