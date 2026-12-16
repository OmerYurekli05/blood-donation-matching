// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorBoundary from "./ErrorBoundary";

function BrokenChild(): ReactNode {
  throw new Error("Beklenmeyen render hatası");
}

describe("ErrorBoundary", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("hata fırlatan alt bileşende uyarı mesajı ve sayfayı yenile butonunu gösterir", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert").textContent).toContain("Beklenmeyen bir hata oluştu.");
    expect(screen.getByRole("button", { name: "Sayfayı yenile" })).toBeTruthy();
  });
});
