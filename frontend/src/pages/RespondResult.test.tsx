import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import RespondResult from "./RespondResult";

function renderAt(path: string): string {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <RespondResult />
    </MemoryRouter>,
  );
}

describe("N4+N5: RespondResult Sayfası (RespondResult.test.tsx)", () => {
  it("accepted sonucunda teşekkür mesajı ve hastane bilgisini gösterir", () => {
    const html = renderAt("/respond?result=accepted&hospital=Balcal%C4%B1%20Hastanesi");
    expect(html).toContain("Katılımınız için teşekkürler!");
    expect(html).toContain("Hastane: Balcalı Hastanesi, lütfen kimliğinizle başvurun.");
  });

  it("accepted sonucunda hospital yoksa genel başvuru mesajını gösterir", () => {
    const html = renderAt("/respond?result=accepted");
    expect(html).toContain("Katılımınız için teşekkürler!");
    expect(html).toContain("Lütfen ilgili hastaneye kimliğinizle başvurun.");
  });

  it("declined sonucunda ret onay mesajını gösterir", () => {
    const html = renderAt("/respond?result=declined");
    expect(html).toContain("Yanıtınız kaydedildi");
    expect(html).toContain("müsait olmadığınız kaydedildi");
  });

  it("already sonucunda daha önce yanıtlandığını bildirir", () => {
    const html = renderAt("/respond?result=already");
    expect(html).toContain("Bu talebe zaten yanıt verdiniz");
  });

  it("expired sonucunda talebin artık geçerli olmadığını bildirir", () => {
    const html = renderAt("/respond?result=expired");
    expect(html).toContain("Bu talep artık geçerli değil");
  });

  it("invalid veya eksik result parametresinde geçersiz bağlantı mesajı gösterir", () => {
    expect(renderAt("/respond?result=invalid")).toContain("Geçersiz bağlantı");
    expect(renderAt("/respond")).toContain("Geçersiz bağlantı");
    expect(renderAt("/respond?result=bilinmeyen")).toContain("Geçersiz bağlantı");
  });
});
