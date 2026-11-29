import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AuthContext, type AuthContextType } from "@/context/AuthContext";
import Register from "./Register";
import {
  buildRegisterInput,
  calculateAge,
  isFutureDate,
  isValidCalendarDate,
  type RegisterFormData,
} from "./registerUtils";

vi.mock("@/components/LocationPicker", () => ({
  default: () => <div data-testid="location-picker" />,
}));

function renderRegisterPage(
  authValue?: Partial<AuthContextType>,
  initialEntries: string[] = ["/register"],
): string {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const defaultAuth: AuthContextType = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    loginWithResponse: vi.fn(),
    logout: vi.fn(),
    ...authValue,
  };

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={defaultAuth}>
        <MemoryRouter initialEntries={initialEntries}>
          <Register />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("F12 & F13: Kayıt Sayfası ve Rol Seçimi (Register.test.tsx)", () => {
  const fixedReferenceDate = new Date("2026-11-22T12:00:00Z");

  const baseFormData: RegisterFormData = {
    name: "Ayşe Yılmaz",
    email: "ayse@example.com",
    password: "Guclu.Sifre1",
    phone: "05551112233",
    bloodType: "O_NEG",
    selectedLocation: { latitude: 37.0017, longitude: 35.3289 },
  };

  describe("registerUtils Birim Testleri", () => {
    describe("F13: Requester Rolü Doğrulama Testleri", () => {
      it("requester için donor alanı içermeyen payload oluşturur", () => {
        const result = buildRegisterInput({
          role: "requester",
          name: "Mehmet Kaya",
          email: "mehmet@example.com",
          password: "Guclu.Sifre1",
          phone: "05551112233",
        });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.role).toBe("requester");
          expect("donor" in result.data).toBe(false);
          expect(result.data.name).toBe("Mehmet Kaya");
          expect(result.data.email).toBe("mehmet@example.com");
          expect(result.data.phone).toBe("+905551112233");
        }
      });

      it("requester için telefon isteğe bağlıdır, boşken gönderilmez", () => {
        const result = buildRegisterInput({
          role: "requester",
          name: "Mehmet Kaya",
          email: "mehmet@example.com",
          password: "Guclu.Sifre1",
          phone: "  ",
        });

        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.role).toBe("requester");
          expect("donor" in result.data).toBe(false);
          expect(result.data.phone).toBeUndefined();
        }
      });

      it("requester için konum veya kan grubu zorunlu değildir", () => {
        const result = buildRegisterInput({
          role: "requester",
          name: "Mehmet Kaya",
          email: "mehmet@example.com",
          password: "Guclu.Sifre1",
          selectedLocation: null,
          bloodType: undefined,
        });

        expect(result.success).toBe(true);
      });

      it("requester için geçersiz e-posta veya kısa şifre hata verir", () => {
        const invalidEmailResult = buildRegisterInput({
          role: "requester",
          name: "Mehmet Kaya",
          email: "gecersiz-email",
          password: "Guclu.Sifre1",
        });
        expect(invalidEmailResult.success).toBe(false);

        const shortPasswordResult = buildRegisterInput({
          role: "requester",
          name: "Mehmet Kaya",
          email: "mehmet@example.com",
          password: "123",
        });
        expect(shortPasswordResult.success).toBe(false);
      });
    });

    describe("isValidCalendarDate Takvim Doğrulaması", () => {
      it("geçerli takvim tarihlerini kabul eder", () => {
        expect(isValidCalendarDate("2024-02-29")).toBe(true); // artık yıl
        expect(isValidCalendarDate("2026-02-28")).toBe(true);
        expect(isValidCalendarDate("2000-01-31")).toBe(true);
        expect(isValidCalendarDate("1995-04-30")).toBe(true);
      });

      it("takvimde var olmayan imkansız tarihleri (2026-02-30 vb.) reddeder", () => {
        expect(isValidCalendarDate("2026-02-30")).toBe(false); // Şubat 30 olamaz
        expect(isValidCalendarDate("2026-02-29")).toBe(false); // 2026 artık yıl değil
        expect(isValidCalendarDate("2026-04-31")).toBe(false); // Nisan 30 çeker
        expect(isValidCalendarDate("2026-06-31")).toBe(false); // Haziran 30 çeker
        expect(isValidCalendarDate("2026-09-31")).toBe(false); // Eylül 30 çeker
        expect(isValidCalendarDate("2026-11-31")).toBe(false); // Kasım 30 çeker
        expect(isValidCalendarDate("2026-13-01")).toBe(false); // Geçersiz ay
        expect(isValidCalendarDate("2026-00-10")).toBe(false); // Geçersiz ay
        expect(isValidCalendarDate("gecersiz-tarih")).toBe(false);
      });
    });

    it("doğum tarihine göre yaşı doğru hesaplar", () => {
      expect(calculateAge("2008-11-22", fixedReferenceDate)).toBe(18);
      expect(calculateAge("2008-11-23", fixedReferenceDate)).toBe(17);
      expect(calculateAge("1961-11-22", fixedReferenceDate)).toBe(65);
      expect(calculateAge("1960-11-22", fixedReferenceDate)).toBe(66);
    });

    it("gelecek tarih kontrolünü doğru yapar", () => {
      expect(isFutureDate("2026-11-23", fixedReferenceDate)).toBe(true);
      expect(isFutureDate("2026-11-22", fixedReferenceDate)).toBe(false);
      expect(isFutureDate("2026-05-20", fixedReferenceDate)).toBe(false);
    });

    it("isteğe bağlı alanlar boş bırakıldığında payload'a dahil edilmez", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          gender: "",
          birthDate: "",
          lastDonationDate: "",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(true);
      if (result.success && result.data.role === "donor") {
        expect(result.data.role).toBe("donor");
        expect(result.data.donor.bloodType).toBe("O_NEG");
        expect(result.data.donor.gender).toBeUndefined();
        expect(result.data.donor.birthDate).toBeUndefined();
        expect(result.data.donor.lastDonationDate).toBeUndefined();
      }
    });

    it("geçerli isteğe bağlı alanlarla (cinsiyet, doğum tarihi, son bağış tarihi) payload eksiksiz oluşturulur", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          gender: "female",
          birthDate: "1999-04-12",
          lastDonationDate: "2026-05-20",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(true);
      if (result.success && result.data.role === "donor") {
        expect(result.data.donor.gender).toBe("female");
        expect(result.data.donor.birthDate).toBe("1999-04-12");
        expect(result.data.donor.lastDonationDate).toBe("2026-05-20");
      }
    });

    it("imkansız takvim tarihindeki doğum tarihi (örn. 2000-02-30) reddedilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          birthDate: "2000-02-30",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Geçerli bir doğum tarihi girin.");
      }
    });

    it("imkansız takvim tarihindeki son bağış tarihi (örn. 2026-02-30) reddedilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          lastDonationDate: "2026-02-30",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Geçerli bir son bağış tarihi girin.");
      }
    });

    it("18 yaşından küçük bağışçı reddedilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          birthDate: "2010-01-01",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Bağışçı 18 ile 65 yaş arasında olmalıdır.");
      }
    });

    it("65 yaşından büyük bağışçı reddedilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          birthDate: "1955-01-01",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Bağışçı 18 ile 65 yaş arasında olmalıdır.");
      }
    });

    it("tam 18 ve 65 sınır yaşındaki bağışçılar kabul edilir", () => {
      const result18 = buildRegisterInput(
        { ...baseFormData, birthDate: "2008-11-22" },
        fixedReferenceDate,
      );
      expect(result18.success).toBe(true);

      const result65 = buildRegisterInput(
        { ...baseFormData, birthDate: "1961-11-22" },
        fixedReferenceDate,
      );
      expect(result65.success).toBe(true);
    });

    it("gelecekteki son bağış tarihi reddedilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          lastDonationDate: "2026-11-25",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Son bağış tarihi gelecekte bir tarih olamaz.");
      }
    });

    it("bugünün son bağış tarihi kabul edilir", () => {
      const result = buildRegisterInput(
        {
          ...baseFormData,
          lastDonationDate: "2026-11-22",
        },
        fixedReferenceDate,
      );

      expect(result.success).toBe(true);
    });

    it("konum seçilmemişse donor için hata döner", () => {
      const result = buildRegisterInput({
        ...baseFormData,
        selectedLocation: null,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe("Lütfen haritadan konumunuzu seçin.");
      }
    });
  });

  describe("Register Sayfası Render ve Rol Seçimi Testleri", () => {
    it("bağışçı için telefon alanı zorunludur", () => {
      const html = renderRegisterPage();

      expect(html).toContain("Telefon *");
      expect(html).not.toContain("Telefon (isteğe bağlı)");
      expect(html).toMatch(/<input[^>]*id="phone"[^>]*required=""/);
    });

    it("talep eden için telefon alanı isteğe bağlıdır", () => {
      const html = renderRegisterPage(undefined, ["/register?role=requester"]);

      expect(html).toContain("Telefon (isteğe bağlı)");
      expect(html).toContain('id="phone"');
      expect(html).not.toMatch(/<input[^>]*id="phone"[^>]*required=""/);
    });
    it("varsayılan olarak bağışçı rolünü başlatır ve donor alanlarını gösterir", () => {
      const html = renderRegisterPage();
      expect(html).toContain("Gönüllü Bağışçı Kaydı");
      expect(html).toContain("Bağışçı olmak istiyorum");
      expect(html).toContain("Kan talep etmek istiyorum");

      expect(html).toContain('id="role-donor"');
      expect(html).toContain('id="role-requester"');

      // donor alanları render edilir
      expect(html).toContain('id="bloodType"');
      expect(html).toContain('id="gender"');
      expect(html).toContain('id="birthDate"');
      expect(html).toContain('id="lastDonationDate"');
      expect(html).toContain('data-testid="location-picker"');
      expect(html).toContain(
        "Bu bilgiler yalnızca bağışa uygun olup olmadığınızı hesaplamak için kullanılır.",
      );
      expect(html).toContain("Bağışçı Olarak Kaydol");
    });

    it("URL'de ?role=requester olduğunda requester rolünü başlatır ve donor alanlarını gizler", () => {
      const html = renderRegisterPage(undefined, ["/register?role=requester"]);

      expect(html).toContain("Kan Talep Eden Kaydı");
      expect(html).toContain("Acil kan talebinde bulunmak için bilgilerinizi doldurun.");
      expect(html).toContain("Talep Eden Olarak Kaydol");

      // Ortak alanlar render edilir
      expect(html).toContain('id="name"');
      expect(html).toContain('id="email"');
      expect(html).toContain('id="password"');
      expect(html).toContain('id="phone"');

      // Donor alanları gizlenir
      expect(html).not.toContain('id="bloodType"');
      expect(html).not.toContain('id="gender"');
      expect(html).not.toContain('id="birthDate"');
      expect(html).not.toContain('id="lastDonationDate"');
      expect(html).not.toContain('data-testid="location-picker"');
      expect(html).not.toContain(
        "Bu bilgiler yalnızca bağışa uygun olup olmadığınızı hesaplamak için kullanılır.",
      );
    });

    it("kayıt butonunu rol seçimine göre doğru metinle içerir", () => {
      const donorHtml = renderRegisterPage(undefined, ["/register"]);
      expect(donorHtml).toContain("Bağışçı Olarak Kaydol");

      const requesterHtml = renderRegisterPage(undefined, ["/register?role=requester"]);
      expect(requesterHtml).toContain("Talep Eden Olarak Kaydol");
    });
  });
});
