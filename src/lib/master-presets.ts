import type { AccountType } from "@/types/api";

export const PRESET_COLORS = [
  "#0f172a", // Slate
  "#2563eb", // Blue
  "#059669", // Emerald
  "#d97706", // Amber
  "#e11d48", // Rose
  "#7c3aed", // Violet
  "#0891b2", // Cyan
  "#4b5563", // Gray
  "#fb6f92", // Pink
  "#ffcc33", // Yellow
];

export const ACCOUNT_TYPE_OPTIONS: Array<{
  value: AccountType;
  label: string;
  defaultIcon: string;
}> = [
  { value: "bank", label: "Bank", defaultIcon: "landmark" },
  { value: "cash", label: "Tunai", defaultIcon: "banknote" },
  { value: "ewallet", label: "E-Wallet", defaultIcon: "smartphone" },
  { value: "credit_card", label: "Kartu Kredit", defaultIcon: "credit-card" },
  { value: "investment", label: "Investasi", defaultIcon: "trending-up" },
  { value: "other", label: "Lainnya", defaultIcon: "wallet" },
];

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
  credit_card: "Kartu Kredit",
  investment: "Investasi",
  other: "Lainnya",
};

export const ACCOUNT_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "landmark", label: "Bank" },
  { value: "banknote", label: "Tunai" },
  { value: "smartphone", label: "E-Wallet" },
  { value: "credit-card", label: "Kartu" },
  { value: "trending-up", label: "Investasi" },
  { value: "wallet", label: "Dompet" },
];

export const CATEGORY_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "utensils", label: "Makan" },
  { value: "shopping-bag", label: "Belanja" },
  { value: "car", label: "Transport" },
  { value: "home", label: "Rumah" },
  { value: "zap", label: "Tagihan" },
  { value: "heart-pulse", label: "Kesehatan" },
  { value: "gamepad-2", label: "Hiburan" },
  { value: "graduation-cap", label: "Edukasi" },
  { value: "plane", label: "Travel" },
  { value: "briefcase", label: "Gaji / Kerja" },
  { value: "trending-up", label: "Investasi" },
  { value: "gift", label: "Hadiah" },
  { value: "tag", label: "Lainnya" },
];
