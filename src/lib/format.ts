const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return idrFormatter.format(amount || 0);
}

/**
 * Menghapus semua karakter selain angka dan membuang nol di depan
 * (kecuali jika nilainya memang "0").
 */
export function sanitizeNumericString(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/^0+(?=\d)/, "");
}

/**
 * Memformat angka/string digit menjadi pemisah ribuan bertitik (misal: "100.000").
 */
export function formatThousand(value: string | number): string {
  const raw =
    typeof value === "number"
      ? Number.isFinite(value)
        ? String(Math.trunc(Math.max(0, value)))
        : ""
      : sanitizeNumericString(value);

  if (!raw) return "";
  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Mengubah nilai tanggal dari GAS (baik "YYYY-MM-DD" maupun ISO string)
 * menjadi format "YYYY-MM-DD" sesuai zona waktu lokal pengguna.
 */
export function toDateInputValue(value: string | Date): string {
  if (!value) return "";

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateDisplay(value: string): string {
  const normalized = toDateInputValue(value);
  if (!normalized) return "-";

  const [y, m, d] = normalized.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

export function getCurrentPeriod(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getMonthDateRange(period: string): {
  start_date: string;
  end_date: string;
} {
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, "0");

  return {
    start_date: `${year}-${mm}-01`,
    end_date: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}
