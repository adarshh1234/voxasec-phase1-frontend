import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DashboardPage from "@/app/console/dashboard/page";
import ScansHistoryPage from "@/app/console/scans/page";
import * as apiClient from "@/lib/api/client";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/console/dashboard",
}));

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe("Dashboard & Scans loading, empty, and error states", () => {
  it("renders Dashboard zero-state when totalScans is 0", async () => {
    vi.spyOn(apiClient, "getDashboardStats").mockResolvedValueOnce({
      totalScans: 0,
      openFindings: 0,
      criticalCount: 0,
      avgSecurityScore: 100,
      suppressedCount: 0,
      findingsBySeverity: [],
      findingsByCategory: [],
      findingsByAgent: [],
      trendOverTime: [],
      recentScans: [],
    });

    renderWithQuery(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByText(/No scans in this period/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Run your first scan/i })).toBeInTheDocument();
    });
  });

  it("renders Scans error state with Retry button when API fails", async () => {
    vi.spyOn(apiClient, "getScans").mockRejectedValueOnce(new Error("Network offline"));

    renderWithQuery(<ScansHistoryPage />);
    await waitFor(() => {
      expect(screen.getByText(/Network offline/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    });
  });
});
