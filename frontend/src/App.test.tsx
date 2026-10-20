import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import App from "./App";

describe("App", () => {
  it("uygulama başlığını gösterir", () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain("Blood Donation Matching");
    expect(html).toContain("Kan Bağışına Katıl");
  });
});