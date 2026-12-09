import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPost } from "@/lib/api-client";
import { accountService } from "@/services/account.service";
import { dashboardService } from "@/services/dashboard.service";
import { expenseService } from "@/services/transaction.service";

vi.mock("@/lib/api-client", () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));

describe("Service caching & invalidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountService.invalidateCache();
    dashboardService.invalidateCache();
    expenseService.invalidateCache();
  });

  it("menyimpan hasil getAll ke cache dan menginvalidasi cache akun serta dashboard saat expense dibuat", async () => {
    vi.mocked(apiGet)
      .mockResolvedValueOnce([{ id: "ACC000001", name: "BCA" }]) // accounts
      .mockResolvedValueOnce({ summary: { current_asset: 1000000 } }) // dashboard
      .mockResolvedValueOnce([{ id: "EXP000001", amount: 50000 }]); // expenses

    await accountService.getAll();
    await dashboardService.getSummary("2026-12-01", "2026-12-31", "2026-12");
    await expenseService.getAll();

    expect(accountService.getCached()).toHaveLength(1);
    expect(
      dashboardService.getCached("2026-12-01", "2026-12-31", "2026-12"),
    ).not.toBeNull();
    expect(expenseService.getCached()).toHaveLength(1);

    vi.mocked(apiPost).mockResolvedValueOnce({
      id: "EXP000002",
      amount: 20000,
    });

    await expenseService.create({
      date: "2026-12-09",
      account_id: "ACC000001",
      category_id: "CAT000001",
      amount: 20000,
    });

    expect(expenseService.getCached()).toBeNull();
    expect(accountService.getCached()).toBeNull();
    expect(
      dashboardService.getCached("2026-12-01", "2026-12-31", "2026-12"),
    ).toBeNull();
  });
});
