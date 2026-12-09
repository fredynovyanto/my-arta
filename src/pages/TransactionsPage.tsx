import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import { SwipeableTransactionRow } from "@/components/transactions/SwipeableTransactionRow";
import { toast } from "sonner";
import { TransactionFormDialog } from "@/components/transactions/TransactionFormDialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiClientError } from "@/lib/api-client";
import {
  formatCurrency,
  formatDateDisplay,
  getCurrentPeriod,
} from "@/lib/format";
import {
  buildUnifiedTransactions,
  formatMonthPeriodLabel,
  formatTransactionGroupDate,
  groupTransactionsByDate,
  shiftMonthPeriod,
  TRANSACTION_KIND_LABEL,
  type TransactionKind,
  type UnifiedTransaction,
} from "@/lib/transaction-helpers";
import { cn } from "@/lib/utils";
import { accountService } from "@/services/account.service";
import { categoryService } from "@/services/category.service";
import {
  expenseService,
  incomeService,
  transferService,
} from "@/services/transaction.service";
import type { Account, Category, Expense, Income, Transfer } from "@/types/api";

type TypeFilter = "all" | TransactionKind;
type PeriodMode = "month" | "all";

export function TransactionsPage() {
  const [incomes, setIncomes] = useState<Income[]>(
    () => incomeService.getCached() ?? [],
  );
  const [expenses, setExpenses] = useState<Expense[]>(
    () => expenseService.getCached() ?? [],
  );
  const [transfers, setTransfers] = useState<Transfer[]>(
    () => transferService.getCached() ?? [],
  );
  const [accounts, setAccounts] = useState<Account[]>(
    () => accountService.getCached() ?? [],
  );
  const [categories, setCategories] = useState<Category[]>(
    () => categoryService.getCached() ?? [],
  );

  const [loading, setLoading] = useState<boolean>(
    () =>
      !(
        incomeService.getCached() &&
        expenseService.getCached() &&
        transferService.getCached() &&
        accountService.getCached() &&
        categoryService.getCached()
      ),
  );
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Filter state
  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [period, setPeriod] = useState<string>(() => getCurrentPeriod());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  // Modal Form state
  const [formOpen, setFormOpen] = useState(false);
  const [defaultKind, setDefaultKind] = useState<TransactionKind>("expense");
  const [editingItem, setEditingItem] = useState<UnifiedTransaction | null>(
    null,
  );

  // Dialog Hapus state
  const [deleteTarget, setDeleteTarget] = useState<UnifiedTransaction | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [openRowKey, setOpenRowKey] = useState<string | null>(null);
  const [selectedBalanceAccountId, setSelectedBalanceAccountId] =
    useState<string>("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      incomeService.getAll(),
      expenseService.getAll(),
      transferService.getAll(),
      accountService.getAll(),
      categoryService.getAll(),
    ])
      .then(([incList, expList, trfList, accList, catList]) => {
        if (cancelled) return;
        setIncomes(incList);
        setExpenses(expList);
        setTransfers(trfList);
        setAccounts(accList);
        setCategories(catList);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : "Gagal memuat data transaksi.";
        setError(message);
        if (reloadTick > 0) toast.error(message);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const openCreateModal = (kind: TransactionKind = "expense") => {
    setEditingItem(null);
    setDefaultKind(kind);
    setFormOpen(true);
  };

  const openEditModal = (tx: UnifiedTransaction) => {
    setEditingItem(tx);
    setDefaultKind(tx.kind);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      if (deleteTarget.kind === "income") {
        await incomeService.remove(deleteTarget.id);
      } else if (deleteTarget.kind === "expense") {
        await expenseService.remove(deleteTarget.id);
      } else {
        await transferService.remove(deleteTarget.id);
      }

      toast.success(
        `${TRANSACTION_KIND_LABEL[deleteTarget.kind]} berhasil dihapus.`,
      );
      setDeleteTarget(null);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menghapus transaksi.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const accountMap = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc])),
    [accounts],
  );

  const selectableBalanceAccounts = useMemo(() => {
    const active = accounts.filter((acc) => acc.is_active);
    return active.length > 0 ? active : accounts;
  }, [accounts]);

  const effectiveBalanceAccount = useMemo(() => {
    if (selectableBalanceAccounts.length === 0) return undefined;
    return (
      selectableBalanceAccounts.find(
        (acc) => acc.id === selectedBalanceAccountId,
      ) ??
      accounts.find((acc) => acc.id === selectedBalanceAccountId) ??
      selectableBalanceAccounts[0]
    );
  }, [selectableBalanceAccounts, accounts, selectedBalanceAccountId]);

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories],
  );

  const allTransactions = useMemo(
    () => buildUnifiedTransactions(incomes, expenses, transfers),
    [incomes, expenses, transfers],
  );

  // Scope periode + rekening untuk kartu ringkasan dan basis filter tabel
  const scopedTransactions = useMemo(() => {
    return allTransactions.filter((tx) => {
      if (periodMode === "month" && !tx.date.startsWith(period)) {
        return false;
      }

      if (accountFilter !== "all") {
        if (tx.kind === "transfer") {
          if (
            tx.from_account_id !== accountFilter &&
            tx.to_account_id !== accountFilter
          ) {
            return false;
          }
        } else if (tx.account_id !== accountFilter) {
          return false;
        }
      }

      return true;
    });
  }, [allTransactions, periodMode, period, accountFilter]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    scopedTransactions.forEach((tx) => {
      if (tx.kind === "income") totalIncome += tx.amount;
      else if (tx.kind === "expense") totalExpense += tx.amount;
    });

    return {
      totalIncome,
      totalExpense,
    };
  }, [scopedTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();

    return scopedTransactions.filter((tx) => {
      if (typeFilter !== "all" && tx.kind !== typeFilter) return false;

      if (!q) return true;

      const catName = tx.category_id
        ? (categoryMap.get(tx.category_id)?.name ?? "")
        : "transfer antar rekening";
      const accNames =
        tx.kind === "transfer"
          ? `${accountMap.get(tx.from_account_id ?? "")?.name ?? ""} ${accountMap.get(tx.to_account_id ?? "")?.name ?? ""}`
          : (accountMap.get(tx.account_id ?? "")?.name ?? "");

      const haystack =
        `${tx.id} ${tx.note} ${catName} ${accNames}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [scopedTransactions, typeFilter, search, categoryMap, accountMap]);

  const groupedTransactions = useMemo(
    () => groupTransactionsByDate(filteredTransactions),
    [filteredTransactions],
  );

  const typeTabs: Array<{ value: TypeFilter; label: string }> = [
    { value: "all", label: "Semua" },
    { value: "expense", label: "Pengeluaran" },
    { value: "income", label: "Pemasukan" },
    { value: "transfer", label: "Transfer" },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Navigasi Periode */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
          <p className="text-sm text-muted-foreground">
            Catat dan kelola pemasukan, pengeluaran, serta transfer antar
            rekening
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {periodMode === "month" && (
            <div className="flex items-center rounded-lg border bg-background p-1 shadow-2xs">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPeriod((p) => shiftMonthPeriod(p, -1))}
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[130px] px-2 text-center text-sm font-medium">
                {formatMonthPeriodLabel(period)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPeriod((p) => shiftMonthPeriod(p, 1))}
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          <Button
            variant={periodMode === "all" ? "secondary" : "outline"}
            size="sm"
            onClick={() =>
              setPeriodMode((m) => (m === "month" ? "all" : "month"))
            }
          >
            <Calendar className="mr-1.5 h-4 w-4" />
            {periodMode === "all" ? "Semua Waktu" : "Per Bulan"}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Muat ulang transaksi"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>

          <Button onClick={() => openCreateModal("expense")}>
            <Plus className="mr-2 h-4 w-4" />
            Catat Transaksi
          </Button>
        </div>
      </div>

      {/* Ringkasan KPI (1 Baris: Pemasukan, Pengeluaran, Saldo Rekening) */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="grid grid-cols-3 divide-x p-0">
          {/* Pemasukan */}
          <div className="flex min-w-0 flex-col justify-between p-2.5 sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
                Pemasukan
              </span>
              <div className="hidden rounded-md bg-emerald-500/10 p-1.5 text-emerald-600 sm:block">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-1 truncate text-xs font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400 sm:mt-2 sm:text-xl lg:text-2xl">
              {formatCurrency(summary.totalIncome)}
            </div>
            <p className="mt-1 truncate text-[10px] text-muted-foreground sm:text-xs">
              {periodMode === "month"
                ? formatMonthPeriodLabel(period)
                : "Seluruh periode"}
            </p>
          </div>

          {/* Pengeluaran */}
          <div className="flex min-w-0 flex-col justify-between p-2.5 sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
                Pengeluaran
              </span>
              <div className="hidden rounded-md bg-rose-500/10 p-1.5 text-rose-600 sm:block">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-1 truncate text-xs font-bold tracking-tight text-rose-600 tabular-nums dark:text-rose-400 sm:mt-2 sm:text-xl lg:text-2xl">
              {formatCurrency(summary.totalExpense)}
            </div>
            <p className="mt-1 truncate text-[10px] text-muted-foreground sm:text-xs">
              {periodMode === "month"
                ? formatMonthPeriodLabel(period)
                : "Seluruh periode"}
            </p>
          </div>

          {/* Saldo Rekening (1 Rekening Terpilih) */}
          <div className="flex min-w-0 flex-col justify-between p-2.5 sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">
                Saldo Rekening
              </span>
              <div className="hidden rounded-md bg-blue-500/10 p-1.5 text-blue-600 sm:block">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-1 truncate text-xs font-bold tracking-tight text-foreground tabular-nums sm:mt-2 sm:text-xl lg:text-2xl">
              {effectiveBalanceAccount
                ? formatCurrency(effectiveBalanceAccount.current_balance)
                : "-"}
            </div>
            <div className="mt-1 sm:mt-1.5">
              <Select
                value={effectiveBalanceAccount?.id ?? ""}
                onValueChange={(val) => {
                  if (val) setSelectedBalanceAccountId(val);
                }}
                disabled={selectableBalanceAccounts.length === 0}
              >
                <SelectTrigger className="h-6! w-full px-1.5 text-[10px] sm:h-7! sm:px-2 sm:text-xs">
                  <SelectValue placeholder="Pilih rekening">
                    <span className="truncate">
                      {effectiveBalanceAccount?.name ?? "Pilih rekening"}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="min-w-(--anchor-width) w-max">
                  {selectableBalanceAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                      {!acc.is_active ? " (Nonaktif)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Banner */}
      {error && !loading && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Filter & Tabel Transaksi */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">Riwayat Transaksi</CardTitle>
              <CardDescription>Diurutkan dari tanggal terbaru</CardDescription>
            </div>

            {/* Tab Filter Tipe */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1">
              {typeTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setTypeFilter(tab.value)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    typeFilter === tab.value
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari catatan, kategori, rekening, atau ID..."
                className="pl-8"
              />
            </div>

            <Select
              value={accountFilter}
              onValueChange={(val) => {
                if (val) setAccountFilter(val);
              }}
            >
              <SelectTrigger className="sm:w-56">
                <SelectValue placeholder="Filter Rekening">
                  {accountFilter === "all"
                    ? "Semua Rekening"
                    : (accountMap.get(accountFilter)?.name ??
                      "Filter Rekening")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Rekening</SelectItem>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading && allTransactions.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-lg bg-muted/60 animate-pulse"
                />
              ))}
            </div>
          ) : groupedTransactions.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">
                {allTransactions.length === 0
                  ? "Belum ada transaksi tercatat."
                  : "Tidak ada transaksi yang cocok dengan filter saat ini."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCreateModal("expense")}
                >
                  + Pengeluaran
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCreateModal("income")}
                >
                  + Pemasukan
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openCreateModal("transfer")}
                >
                  + Transfer
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedTransactions.map((group) => {
                const { dateLabel, dayLabel } = formatTransactionGroupDate(
                  group.date,
                );

                return (
                  <section key={group.date} className="space-y-1">
                    {/* Header Tanggal & Total Harian */}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b pb-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {dateLabel}
                        </span>
                        {dayLabel && <span>{dayLabel}</span>}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
                        {group.totalExpense > 0 && (
                          <span>
                            Pengeluaran:{" "}
                            <span className="font-medium text-foreground">
                              {formatCurrency(group.totalExpense)}
                            </span>
                          </span>
                        )}
                        {group.totalIncome > 0 && (
                          <span>
                            Pemasukan:{" "}
                            <span className="font-medium text-foreground">
                              {formatCurrency(group.totalIncome)}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Daftar Transaksi pada Tanggal Tersebut */}
                    <div className="divide-y divide-border/50">
                      {group.items.map((tx) => {
                        const rowKey = `${tx.kind}-${tx.id}`;

                        return (
                          <SwipeableTransactionRow
                            key={rowKey}
                            tx={tx}
                            category={
                              tx.category_id
                                ? categoryMap.get(tx.category_id)
                                : undefined
                            }
                            account={
                              tx.account_id
                                ? accountMap.get(tx.account_id)
                                : undefined
                            }
                            fromAcc={
                              tx.from_account_id
                                ? accountMap.get(tx.from_account_id)
                                : undefined
                            }
                            toAcc={
                              tx.to_account_id
                                ? accountMap.get(tx.to_account_id)
                                : undefined
                            }
                            isOpen={openRowKey === rowKey}
                            onOpenChange={(open) =>
                              setOpenRowKey(open ? rowKey : null)
                            }
                            onEdit={(item) => {
                              setOpenRowKey(null);
                              openEditModal(item);
                            }}
                            onDelete={(item) => {
                              setOpenRowKey(null);
                              setDeleteTarget(item);
                            }}
                          />
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit Transaksi */}
      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editingItem}
        defaultKind={defaultKind}
        accounts={accounts}
        categories={categories}
        onSaved={handleRefresh}
      />

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus Transaksi?</DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  Transaksi{" "}
                  <span className="font-semibold text-foreground">
                    {TRANSACTION_KIND_LABEL[deleteTarget.kind]}
                  </span>{" "}
                  senilai{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(deleteTarget.amount)}
                  </span>{" "}
                  pada {formatDateDisplay(deleteTarget.date)} akan dihapus
                  permanen dan saldo rekening terkait otomatis dikembalikan.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
