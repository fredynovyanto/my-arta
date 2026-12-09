import { describe, expect, it } from "vitest";
import {
  buildUnifiedTransactions,
  formatMonthPeriodLabel,
  shiftMonthPeriod,
} from "@/lib/transaction-helpers";
import type { Expense, Income, Transfer } from "@/types/api";

describe("transaction-helpers", () => {
  describe("buildUnifiedTransactions", () => {
    it("menggabungkan income, expense, dan transfer lalu mengurutkan dari terbaru", () => {
      const incomes: Income[] = [
        {
          id: "INC000001",
          date: "2026-12-01",
          account_id: "ACC000001",
          category_id: "CAT000002",
          amount: 5000000,
          note: "Gaji",
          created_at: "2026-12-01 08:00:00",
          updated_at: "2026-12-01 08:00:00",
        },
      ];

      const expenses: Expense[] = [
        {
          id: "EXP000001",
          date: "2026-12-05",
          account_id: "ACC000001",
          category_id: "CAT000001",
          amount: 50000,
          note: "Makan siang",
          created_at: "2026-12-05 12:00:00",
          updated_at: "2026-12-05 12:00:00",
        },
        {
          id: "EXP000002",
          date: "2026-12-05",
          account_id: "ACC000001",
          category_id: "CAT000001",
          amount: 25000,
          note: "Kopi",
          created_at: "2026-12-05 15:00:00",
          updated_at: "2026-12-05 15:00:00",
        },
      ];

      const transfers: Transfer[] = [
        {
          id: "TRF000001",
          date: "2026-12-03",
          from_account_id: "ACC000001",
          to_account_id: "ACC000002",
          amount: 300000,
          note: "Top up e-wallet",
          created_at: "2026-12-03 10:00:00",
          updated_at: "2026-12-03 10:00:00",
        },
      ];

      const result = buildUnifiedTransactions(incomes, expenses, transfers);

      expect(result).toHaveLength(4);
      // Urutan diharapkan: EXP000002 (5 Des 15:00) -> EXP000001 (5 Des 12:00) -> TRF000001 (3 Des) -> INC000001 (1 Des)
      expect(result.map((item) => item.id)).toEqual([
        "EXP000002",
        "EXP000001",
        "TRF000001",
        "INC000001",
      ]);
      expect(result[2]).toMatchObject({
        kind: "transfer",
        from_account_id: "ACC000001",
        to_account_id: "ACC000002",
      });
    });

    it("menggunakan ID secara descending sebagai tie-breaker jika date dan created_at sama", () => {
      const expenses: Expense[] = [
        {
          id: "EXP000001",
          date: "2026-12-05",
          account_id: "ACC000001",
          category_id: "CAT000001",
          amount: 10000,
          note: "",
          created_at: "2026-12-05 10:00:00",
          updated_at: "",
        },
        {
          id: "EXP000009",
          date: "2026-12-05",
          account_id: "ACC000001",
          category_id: "CAT000001",
          amount: 20000,
          note: "",
          created_at: "2026-12-05 10:00:00",
          updated_at: "",
        },
      ];

      const result = buildUnifiedTransactions([], expenses, []);
      expect(result.map((i) => i.id)).toEqual(["EXP000009", "EXP000001"]);
    });
  });

  describe("shiftMonthPeriod", () => {
    it("menggeser bulan maju dan mundur termasuk lintas tahun", () => {
      expect(shiftMonthPeriod("2026-12", 1)).toBe("2027-01");
      expect(shiftMonthPeriod("2026-01", -1)).toBe("2025-12");
      expect(shiftMonthPeriod("2026-06", -2)).toBe("2026-04");
    });
  });

  describe("formatMonthPeriodLabel", () => {
    it("memformat periode YYYY-MM menjadi nama bulan dan tahun Indonesia", () => {
      expect(formatMonthPeriodLabel("2026-12")).toBe("Desember 2026");
      expect(formatMonthPeriodLabel("2026-01")).toBe("Januari 2026");
    });
  });
});
