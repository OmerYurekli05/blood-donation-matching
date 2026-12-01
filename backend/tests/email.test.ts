import nodemailer, { type Transporter } from "nodemailer";
import { describe, expect, it, vi } from "vitest";
import type { EmergencyEmailPayload } from "../src/services/email.ts";
import {
  createVerifiedSmtpTransporter,
  escapeHtml,
  renderDonorAcceptedEmail,
  renderEmergencyEmailHtml,
  renderEmergencyEmailText,
  renderNoMatchEmail,
  renderRequestFulfilledEmail,
  resolveSenderAddress,
  sendEmergencyRequestEmail,
} from "../src/services/email.ts";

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

    it("X3: günlük modundaki ağa çıkmayan taşıyıcı (jsonTransport) ile gönderim başarılı sayılır", async () => {
      const logTransporter = nodemailer.createTransport({ jsonTransport: true });

      const result = await sendEmergencyRequestEmail(samplePayload, logTransporter);

      expect(result.messageId).toBeTruthy();
      expect(result.previewUrl).toBe(false);
    });
  });

  describe("Talep Eden Bildirim Şablonları (N8)", () => {
    it("renderDonorAcceptedEmail bağışçı adı, kan grubu, yol mesafesi/süresi ve telefonunu içerir, HTML kaçırır", () => {
      const rendered = renderDonorAcceptedEmail({
        requesterName: "Dr. <Selin>",
        donorName: 'Ali & "Can"',
        donorBloodType: "O_NEG",
        donorPhone: "+905551112233",
        patientBloodType: "A_POS",
        hospitalName: "Balcalı <Hastanesi>",
        distanceKm: 2.4,
        roadDistanceKm: 3.1,
        roadDurationMin: 7,
      });

      expect(rendered.subject).toContain("Balcalı <Hastanesi>");
      expect(rendered.subject).toContain("A Rh+");
      expect(rendered.text).toContain('Ali & "Can"');
      expect(rendered.text).toContain("0 Rh−");
      expect(rendered.text).toContain("3.1 km (yaklaşık 7 dk)");
      expect(rendered.text).toContain("+905551112233");

      expect(rendered.html).toContain("&lt;Selin&gt;");
      expect(rendered.html).toContain("Ali &amp; &quot;Can&quot;");
      expect(rendered.html).toContain("Balcalı &lt;Hastanesi&gt;");
      expect(rendered.html).toContain("+905551112233");
      expect(rendered.html).not.toContain("<Hastanesi>");
    });

    it("renderDonorAcceptedEmail yol mesafesi ve telefon yoksa Haversine ile 'telefon paylaşılmamış' yazar", () => {
      const rendered = renderDonorAcceptedEmail({
        donorName: "Ayşe Yılmaz",
        donorBloodType: "A_POS",
        donorPhone: null,
        patientBloodType: "A_POS",
        hospitalName: "Balcalı Hastanesi",
        distanceKm: 4.5,
        roadDistanceKm: null,
        roadDurationMin: null,
      });

      expect(rendered.text).toContain("4.5 km (kuş uçuşu)");
      expect(rendered.text).toContain("telefon paylaşılmamış");
      expect(rendered.html).toContain("telefon paylaşılmamış");
    });

    it("renderNoMatchEmail arama yarıçapını ve Türk Kızılay önerisini içerir, telefon içermez", () => {
      const rendered = renderNoMatchEmail({
        requesterName: "Mehmet Kaya",
        patientBloodType: "AB_NEG",
        unitsNeeded: 2,
        hospitalName: "Balcalı <Acil>",
        searchRadiusKm: 50,
      });

      expect(rendered.text).toContain("50 km");
      expect(rendered.text).toContain("Türk Kızılay");
      expect(rendered.text).not.toContain("+90");
      expect(rendered.html).toContain("50 km");
      expect(rendered.html).toContain("Türk Kızılay");
      expect(rendered.html).toContain("Balcalı &lt;Acil&gt;");
      expect(rendered.html).not.toContain("<Acil>");
    });

    it("renderRequestFulfilledEmail özet bilgilerini içerir, telefon içermez", () => {
      const rendered = renderRequestFulfilledEmail({
        requesterName: "Mehmet Kaya",
        patientBloodType: "A_POS",
        unitsNeeded: 2,
        hospitalName: "Adana Şehir Hastanesi",
        donatedCount: 2,
      });

      expect(rendered.subject).toContain("Adana Şehir Hastanesi");
      expect(rendered.text).toContain("A Rh+");
      expect(rendered.text).toContain("Tamamlanan Bağış: 2");
      expect(rendered.text).not.toContain("+90");
      expect(rendered.html).toContain("Adana Şehir Hastanesi");
      expect(rendered.html).not.toContain("+90");
    });
  });

  describe("Gerçek SMTP Yapılandırması (N2)", () => {
    it("resolveSenderAddress SMTP_FROM varsa onu, yoksa SMTP_USER'ı, ikisi de yoksa varsayılanı döner", () => {
      expect(
        resolveSenderAddress({
          smtpFrom: '"Kan Bağışı Sistemi" <ornek@gmail.com>',
          smtpUser: "ornek@gmail.com",
        }),
      ).toBe('"Kan Bağışı Sistemi" <ornek@gmail.com>');

      expect(resolveSenderAddress({ smtpFrom: "", smtpUser: "ornek@gmail.com" })).toBe(
        "ornek@gmail.com",
      );

      expect(resolveSenderAddress({ smtpFrom: undefined, smtpUser: undefined })).toBe(
        '"Kan Bağışı Sistemi" <noreply@kanbagisi.local>',
      );
    });

    it("createVerifiedSmtpTransporter bağlantıyı verify() ile doğrular", async () => {
      const mockVerify = vi.fn().mockResolvedValue(true);
      const mockTransporter = { verify: mockVerify } as unknown as Transporter;
      const createTransportSpy = vi
        .spyOn(nodemailer, "createTransport")
        .mockReturnValue(mockTransporter);

      try {
        const transporter = await createVerifiedSmtpTransporter({
          host: "smtp.gmail.com",
          port: 587,
          user: "ornek@gmail.com",
          pass: "app-password",
        });

        expect(transporter).toBe(mockTransporter);
        expect(createTransportSpy).toHaveBeenCalledWith({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: "ornek@gmail.com",
            pass: "app-password",
          },
          // X3: kapalı portta talep dakikalarca beklemesin
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 20_000,
        });
        expect(mockVerify).toHaveBeenCalledTimes(1);
      } finally {
        createTransportSpy.mockRestore();
      }
    });

    it("createVerifiedSmtpTransporter verify() hatasında uygulamayı çökertmez, açıklayıcı günlük yazar", async () => {
      const mockVerify = vi.fn().mockRejectedValue(new Error("Invalid login"));
      const mockTransporter = { verify: mockVerify } as unknown as Transporter;
      const createTransportSpy = vi
        .spyOn(nodemailer, "createTransport")
        .mockReturnValue(mockTransporter);
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      try {
        const transporter = await createVerifiedSmtpTransporter({
          host: "smtp.gmail.com",
          port: 465,
          user: "ornek@gmail.com",
          pass: "wrong-password",
        });

        expect(transporter).toBe(mockTransporter);
        expect(createTransportSpy).toHaveBeenCalledWith(expect.objectContaining({ secure: true }));
        expect(mockVerify).toHaveBeenCalledTimes(1);
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          expect.stringContaining("[SMTP Doğrulama Hatası]"),
          expect.any(Error),
        );
      } finally {
        createTransportSpy.mockRestore();
        consoleErrorSpy.mockRestore();
      }
    });
  });
});
