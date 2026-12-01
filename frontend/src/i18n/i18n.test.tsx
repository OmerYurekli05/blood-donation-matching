// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import NavBar from "@/components/NavBar";
import { AuthContext } from "@/context/AuthContext";
import RespondResult from "@/pages/RespondResult";
import i18n from "./index";
import { formatKm, formatPercent } from "./format";

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage("tr");
  localStorage.removeItem("bdm.lang");
});

describe("TR/EN", () => {
  it("updates the current page, language preference and document when switching languages", async () => {
    expect(i18n.resolvedLanguage).toBe("tr");
    expect(i18n.options.fallbackLng).toEqual(["tr"]);
    render(
      <MemoryRouter initialEntries={["/respond?result=accepted"]}>
        <AuthContext.Provider
          value={{
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            login: vi.fn(),
            loginWithResponse: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <NavBar />
          <RespondResult />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Katılımınız için teşekkürler!" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "TR", pressed: true })).toBeTruthy();
    expect(document.documentElement.lang).toBe("tr");

    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(
      await screen.findByRole("heading", { name: "Thank you for volunteering!" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "EN", pressed: true })).toBeTruthy();
    expect(localStorage.getItem("bdm.lang")).toBe("en");
    expect(document.documentElement.lang).toBe("en");

    const menuToggle = screen.getByRole("button", { name: i18n.t("nav.openMenu") });
    fireEvent.click(menuToggle);
    expect(menuToggle.getAttribute("aria-expanded")).toBe("true");
    const mobileMenu = within(screen.getByRole("menu"));
    expect(mobileMenu.getByRole("button", { name: "EN", pressed: true })).toBeTruthy();
    fireEvent.click(mobileMenu.getByRole("button", { name: "TR" }));
    await waitFor(() => expect(localStorage.getItem("bdm.lang")).toBe("tr"));
    expect(document.documentElement.lang).toBe("tr");
    expect(
      await screen.findByRole("heading", { name: "Katılımınız için teşekkürler!" }),
    ).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(menuToggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menuToggle);
  });

  it.each([
    ["tr", "1.234,5 km", "%75"],
    ["en", "1,234.5 km", "75%"],
  ])("formats distance and percent in %s", async (language, distance, percent) => {
    await i18n.changeLanguage(language);
    expect(formatKm(1234.54)).toBe(distance);
    expect(formatPercent(0.75)).toBe(percent);
    expect(formatKm(null)).toBe("—");
    expect(formatPercent(null)).toBe("—");
  });
});
