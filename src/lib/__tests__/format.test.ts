import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatCurrency,
  formatDateDisplay,
  getCurrentPeriod,
  getMonthDateRange,
  toDateInputValue,
} from "@/lib/format";

describe("format utilities", () => {
  describe("formatCurrency", () => {
    it("memformat angka ke mata uang IDR tanpa desimal", () => {
      // Gunakan regex untuk mengantisipasi non-breaking space dari Intl.NumberFormat
      expect(formatCurrency(150000)).toMatch(/^Rp\s*150\.000$/);
      expect(formatCurrency(0)).toMatch(/^Rp\s*0$/);
    });

    it("menangani angka negatif dan nilai falsy dengan aman", () => {
      expect(formatCurrency(-25000)).toMatch(/^-Rp\s*25\.000$/);
      expect(formatCurrency(Number.NaN)).toMatch(/^Rp\s*0$/);
    });
  });

  describe("toDateInputValue", () => {
    it("mempertahankan string berformat YYYY-MM-DD", () => {
      expect(toDateInputValue("2026-12-09")).toBe("2026-12-09");
    });

    it("mengubah objek Date lokal ke YYYY-MM-DD", () => {
      const date = new Date(2026, 11, 9); // 9 Des 2026
      expect(toDateInputValue(date)).toBe("2026-12-09");
    });

    it("mengembalikan string kosong untuk input kosong atau tidak valid", () => {
      expect(toDateInputValue("")).toBe("");
      expect(toDateInputValue("tanggal-salah")).toBe("");
    });
  });

  describe("formatDateDisplay", () => {
    it("memformat tanggal valid ke tampilan lokal Indonesia", () => {
      const formatted = formatDateDisplay("2026-12-09");
      expect(formatted).toContain("09");
      expect(formatted).toContain("2026");
    });

    it("mengembalikan '-' jika tanggal kosong atau invalid", () => {
      expect(formatDateDisplay("")).toBe("-");
      expect(formatDateDisplay("invalid")).toBe("-");
    });
  });

  describe("getCurrentPeriod", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("mengembalikan periode YYYY-MM sesuai tanggal sistem saat ini", () => {
      vi.setSystemTime(new Date(2026, 0, 15)); // 15 Jan 2026
      expect(getCurrentPeriod()).toBe("2026-01");
    });
  });

  describe("getMonthDateRange", () => {
    it("mengembalikan tanggal awal dan akhir bulan normal", () => {
      expect(getMonthDateRange("2026-12")).toEqual({
        start_date: "2026-12-01",
        end_date: "2026-12-31",
      });
    });

    it("menghitung akhir Februari pada tahun biasa dan tahun kabisat", () => {
      expect(getMonthDateRange("2026-02")).toEqual({
        start_date: "2026-02-01",
        end_date: "2026-02-28",
      });
      expect(getMonthDateRange("2024-02")).toEqual({
        start_date: "2024-02-01",
        end_date: "2024-02-29",
      });
    });
  });
});
