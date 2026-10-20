
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "./pages/Home";

describe("Home", () => {
  it("uygulama başlığını gösterir", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toContain("Blood Donation Matching");
    expect(html).toContain("Kan Bağışına Katıl");
  });
});
