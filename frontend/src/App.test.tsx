import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import Home from "./pages/Home";

describe("Home", () => {
  it("uygulama başlığını ve eylemleri gösterir", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(html).toContain("Blood Donation Matching");
    expect(html).toContain("Kan Bağışına Katıl");
    expect(html).toContain("Kayıt Ol");
    expect(html).toContain('href="/register?role=requester"');
    expect(html).toContain("Acil Kan Talebi");
  });
});
