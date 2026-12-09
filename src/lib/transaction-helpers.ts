import { toDateInputValue } from "@/lib/format";
import type { Expense, Income, Transfer } from "@/types/api";

export type TransactionKind = "expense" | "income" | "transfer";

export interface UnifiedTransaction {
  kind: TransactionKind;
  id: string;
  date: string; // Selalu dinormalisasi ke YYYY-MM-DD
  amount: number;
  note: string;
  created_at: string;
  account_id?: string;
  category_id?: string;
  from_account_id?: string;
  to_account_id?: string;
}

export const TRANSACTION_KIND_LABEL: Record<TransactionKind, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Transfer",
};

export function buildUnifiedTransactions(
  incomes: Income[],
  expenses: Expense[],
  transfers: Transfer[],
): UnifiedTransaction[] {
  const mappedIncomes: UnifiedTransaction[] = incomes.map((item) => ({
    kind: "income",
    id: item.id,
    date: toDateInputValue(item.date),
    amount: Number(item.amount || 0),
    note: item.note || "",
    created_at: item.created_at || "",
    account_id: item.account_id,
    category_id: item.category_id,
  }));

  const mappedExpenses: UnifiedTransaction[] = expenses.map((item) => ({
    kind: "expense",
    id: item.id,
    date: toDateInputValue(item.date),
    amount: Number(item.amount || 0),
    note: item.note || "",
    created_at: item.created_at || "",
    account_id: item.account_id,
    category_id: item.category_id,
  }));

  const mappedTransfers: UnifiedTransaction[] = transfers.map((item) => ({
    kind: "transfer",
    id: item.id,
    date: toDateInputValue(item.date),
    amount: Number(item.amount || 0),
    note: item.note || "",
    created_at: item.created_at || "",
    from_account_id: item.from_account_id,
    to_account_id: item.to_account_id,
  }));

  return [...mappedIncomes, ...mappedExpenses, ...mappedTransfers].sort(
    (a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;

      const createdCmp = b.created_at.localeCompare(a.created_at);
      if (createdCmp !== 0) return createdCmp;

      return b.id.localeCompare(a.id);
    },
  );
}

export function shiftMonthPeriod(period: string, deltaMonths: number): string {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthPeriodLabel(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export interface TransactionDateGroup {
  date: string; // YYYY-MM-DD
  totalExpense: number;
  totalIncome: number;
  items: UnifiedTransaction[];
}

export function groupTransactionsByDate(
  transactions: UnifiedTransaction[],
): TransactionDateGroup[] {
  const groups = new Map<string, TransactionDateGroup>();

  for (const tx of transactions) {
    const dateKey = tx.date || "unknown";
    let group = groups.get(dateKey);

    if (!group) {
      group = {
        date: dateKey,
        totalExpense: 0,
        totalIncome: 0,
        items: [],
      };
      groups.set(dateKey, group);
    }

    if (tx.kind === "expense") {
      group.totalExpense += tx.amount;
    } else if (tx.kind === "income") {
      group.totalIncome += tx.amount;
    }

    group.items.push(tx);
  }

  return Array.from(groups.values());
}

export function formatTransactionGroupDate(dateStr: string): {
  dateLabel: string;
  dayLabel: string;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { dateLabel: dateStr || "-", dayLabel: "" };
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const isCurrentYear = year === new Date().getFullYear();

  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    ...(isCurrentYear ? {} : { year: "numeric" }),
  }).format(date);

  const dayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(date);

  return { dateLabel, dayLabel };
}
