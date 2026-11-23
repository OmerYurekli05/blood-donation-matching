import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DonorDashboard from "./DonorDashboard";
import { apiClient } from "@/api/client";

vi.mock("@/components/LocationPicker", () => ({
    default: () => null,
}));

vi.mock("@/api/client", () => ({
    apiClient: {
        get: vi.fn(),
        patch: vi.fn(),
    },
}));

describe("DonorDashboard", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("shows loading message while fetching donor profile", () => {
        vi.mocked(apiClient.get).mockReturnValue(
            new Promise(() => { }),
        );

        const queryClient = new QueryClient({
            defaultOptions: {
                queries: { retry: false },
            },
        });

        const html = renderToStaticMarkup(
            <QueryClientProvider client={queryClient}>
                <DonorDashboard />
            </QueryClientProvider>,
        );

        expect(html).toContain("Bağışçı bilgileri yükleniyor...");
    });
});
