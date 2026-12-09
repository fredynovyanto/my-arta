import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BudgetFormDialog } from "@/components/budgets/BudgetFormDialog";
import { MasterIcon } from "@/components/common/MasterIcon";
import { Badge } from "@/components/ui/badge";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiClientError } from "@/lib/api-client";
import {
  formatCurrency,
  getCurrentPeriod,
  toDateInputValue,
} from "@/lib/format";
import {
  formatMonthPeriodLabel,
  shiftMonthPeriod,
} from "@/lib/transaction-helpers";
import { cn } from "@/lib/utils";
import { accountService } from "@/services/account.service";
import { budgetService } from "@/services/budget.service";
import { categoryService } from "@/services/category.service";
import type { Account, Budget, BudgetSummaryItem, Category } from "@/types/api";

type BudgetHealthStatus = "safe" | "warning" | "over";
type StatusFilter = "all" | BudgetHealthStatus;

interface EnrichedBudgetRow extends BudgetSummaryItem {
  budgetRecord: Budget | null;
  status: BudgetHealthStatus;
}

function normalizeBudgetPeriod(value: string): string {
  if (/^\d{4}-\d{2}$/.test(value)) return value;
  const normalized = toDateInputValue(value);
  return normalized ? normalized.slice(0, 7) : value;
}

function getBudgetHealthStatus(item: BudgetSummaryItem): BudgetHealthStatus {
  if (item.actual > item.budget) return "over";
  if (item.percentage >= 80) return "warning";
  return "safe";
}

function buildLookupKey(
  period: string,
  accountId: string,
  categoryId: string,
): string {
  return `${period}|${accountId}|${categoryId}`;
}

export function BudgetsPage() {
  const [period, setPeriod] = useState<string>(() => getCurrentPeriod());
  const [reloadTick, setReloadTick] = useState(0);

  const [budgets, setBudgets] = useState<Budget[]>(
    () => budgetService.getCached() ?? [],
  );
  const [summaryItems, setSummaryItems] = useState<BudgetSummaryItem[]>(
    () => budgetService.getCachedSummary({ period: getCurrentPeriod() }) ?? [],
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
        budgetService.getCached() &&
        budgetService.getCachedSummary({ period: getCurrentPeriod() }) &&
        accountService.getCached() &&
        categoryService.getCached()
      ),
  );
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  // Modal Form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  // Dialog Hapus state
  const [deleteTarget, setDeleteTarget] = useState<{
    record: Budget;
    categoryName: string;
    accountName: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      budgetService.getAll(),
      budgetService.getSummary({ period }),
      accountService.getAll(),
      categoryService.getAll(),
    ])
      .then(([budgetList, summaryList, accList, catList]) => {
        if (cancelled) return;
        setBudgets(budgetList);
        setSummaryItems(summaryList);
        setAccounts(accList);
        setCategories(catList);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : "Gagal memuat data budget.";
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
  }, [period, reloadTick]);

  const handlePeriodChange = (deltaMonths: number) => {
    const nextPeriod = shiftMonthPeriod(period, deltaMonths);
    const cached = budgetService.getCachedSummary({ period: nextPeriod });
    setPeriod(nextPeriod);
    setSummaryItems(cached ?? []);
    setLoading(true);
    setError(null);
  };

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const openCreateModal = () => {
    setEditingBudget(null);
    setFormOpen(true);
  };

  const openEditModal = (record: Budget) => {
    setEditingBudget(record);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await budgetService.remove(deleteTarget.record.id);
      toast.success(
        `Budget "${deleteTarget.categoryName} (${deleteTarget.accountName})" berhasil dihapus.`,
      );
      setDeleteTarget(null);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menghapus budget.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const accountMap = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc])),
    [accounts],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories],
  );

  const expenseCategories = useMemo(
    () => categories.filter((cat) => cat.type === "expense"),
    [categories],
  );

  const budgetRecordMap = useMemo(() => {
    const map = new Map<string, Budget>();
    budgets.forEach((b) => {
      const normalizedPeriod = normalizeBudgetPeriod(b.period);
      map.set(buildLookupKey(normalizedPeriod, b.account_id, b.category_id), b);
    });
    return map;
  }, [budgets]);

  const enrichedRows = useMemo<EnrichedBudgetRow[]>(() => {
    return summaryItems
      .map((item) => {
        const normalizedPeriod = normalizeBudgetPeriod(item.period);
        const record =
          budgetRecordMap.get(
            buildLookupKey(normalizedPeriod, item.account_id, item.category_id),
          ) ?? null;

        return {
          ...item,
          period: normalizedPeriod,
          budgetRecord: record,
          status: getBudgetHealthStatus(item),
        };
      })
      .sort((a, b) => b.percentage - a.percentage);
  }, [summaryItems, budgetRecordMap]);

  // Scope filter rekening + kategori untuk metrik ringkasan
  const scopedRows = useMemo(() => {
    return enrichedRows.filter((row) => {
      if (accountFilter !== "all" && row.account_id !== accountFilter) {
        return false;
      }
      if (categoryFilter !== "all" && row.category_id !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [enrichedRows, accountFilter, categoryFilter]);

  const aggregate = useMemo(() => {
    let totalBudget = 0;
    let totalActual = 0;
    let safeCount = 0;
    let warningCount = 0;
    let overCount = 0;

    scopedRows.forEach((row) => {
      totalBudget += row.budget;
      totalActual += row.actual;
      if (row.status === "over") overCount += 1;
      else if (row.status === "warning") warningCount += 1;
      else safeCount += 1;
    });

    const totalRemaining = totalBudget - totalActual;
    const percentage =
      totalBudget > 0 ? Math.round((totalActual / totalBudget) * 1000) / 10 : 0;

    return {
      totalBudget,
      totalActual,
      totalRemaining,
      percentage,
      safeCount,
      warningCount,
      overCount,
      count: scopedRows.length,
    };
  }, [scopedRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    return scopedRows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!q) return true;

      const haystack =
        `${row.category_name} ${row.account_name} ${row.budgetRecord?.id ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [scopedRows, statusFilter, search]);

  const statusTabs: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "Semua" },
    { value: "safe", label: "Aman" },
    { value: "warning", label: "Hampir Habis" },
    { value: "over", label: "Over Budget" },
  ];

  const isTotalOver = aggregate.totalActual > aggregate.totalBudget;
  const isTotalWarning = !isTotalOver && aggregate.percentage >= 80;

  return (
    <div className="space-y-6">
      {/* Header & Navigasi Periode */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Budget & Summary
          </h1>
          <p className="text-sm text-muted-foreground">
            Atur batas pengeluaran bulanan dan pantau realisasinya per rekening
            & kategori
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border bg-background p-1 shadow-2xs">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => handlePeriodChange(-1)}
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
              onClick={() => handlePeriodChange(1)}
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Muat ulang budget"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>

          <Button onClick={openCreateModal}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Budget
          </Button>
        </div>
      </div>

      {/* Ringkasan KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Anggaran
            </CardTitle>
            <div className="rounded-md bg-blue-500/10 p-2 text-blue-600">
              <PiggyBank className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(aggregate.totalBudget)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {aggregate.count} pos budget di {formatMonthPeriodLabel(period)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Realisasi
            </CardTitle>
            <div className="rounded-md bg-amber-500/10 p-2 text-amber-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(aggregate.totalActual)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Serapan anggaran {aggregate.percentage}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {aggregate.totalRemaining >= 0
                ? "Sisa Anggaran"
                : "Melebihi Anggaran"}
            </CardTitle>
            <div
              className={cn(
                "rounded-md p-2",
                aggregate.totalRemaining >= 0
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-rose-500/10 text-rose-600",
              )}
            >
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={cn(
                "text-2xl font-bold tracking-tight",
                aggregate.totalRemaining >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive",
              )}
            >
              {formatCurrency(Math.abs(aggregate.totalRemaining))}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {aggregate.totalRemaining >= 0
                ? "Masih tersedia bulan ini"
                : "Total pembengkakan pengeluaran"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Kesehatan Budget
            </CardTitle>
            <div
              className={cn(
                "rounded-md p-2",
                aggregate.overCount > 0
                  ? "bg-rose-500/10 text-rose-600"
                  : "bg-emerald-500/10 text-emerald-600",
              )}
            >
              {aggregate.overCount > 0 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Badge className="bg-emerald-600 hover:bg-emerald-600/90 text-white">
                {aggregate.safeCount} Aman
              </Badge>
              <Badge
                variant="secondary"
                className="bg-amber-500/15 text-amber-700 dark:text-amber-400"
              >
                {aggregate.warningCount} ≥80%
              </Badge>
              <Badge variant="destructive">{aggregate.overCount} Over</Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Distribusi status seluruh pos aktif
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar Agregat Periode */}
      {aggregate.count > 0 && (
        <Card>
          <CardContent className="pt-6 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">
                Akumulasi Pengeluaran {formatMonthPeriodLabel(period)}:{" "}
                <span className="font-semibold">
                  {formatCurrency(aggregate.totalActual)}
                </span>{" "}
                dari{" "}
                <span className="font-semibold">
                  {formatCurrency(aggregate.totalBudget)}
                </span>
              </span>
              <Badge
                variant={isTotalOver ? "destructive" : "secondary"}
                className={cn(
                  "font-mono",
                  isTotalWarning &&
                    "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                )}
              >
                {aggregate.percentage}%
              </Badge>
            </div>

            <Progress
              value={Math.min(aggregate.percentage, 100)}
              className={cn(
                "h-2.5",
                isTotalOver &&
                  "[&_[data-slot=progress-indicator]]:bg-destructive",
                isTotalWarning &&
                  "[&_[data-slot=progress-indicator]]:bg-amber-500",
              )}
            />
          </CardContent>
        </Card>
      )}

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

      {/* Filter & Tabel Budget Summary */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">
                Detail Realisasi Budget
              </CardTitle>
              <CardDescription>
                Diurutkan dari persentase pemakaian tertinggi
              </CardDescription>
            </div>

            {/* Tab Filter Status */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-muted p-1">
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    statusFilter === tab.value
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
                placeholder="Cari kategori, rekening, atau ID budget..."
                className="pl-8"
              />
            </div>

            <Select
              value={accountFilter}
              onValueChange={(val) => {
                if (val) setAccountFilter(val);
              }}
            >
              <SelectTrigger className="sm:w-48">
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

            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                if (val) setCategoryFilter(val);
              }}
            >
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="Filter Kategori">
                  {categoryFilter === "all"
                    ? "Semua Kategori"
                    : (categoryMap.get(categoryFilter)?.name ??
                      "Filter Kategori")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kategori</SelectItem>
                {expenseCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading && summaryItems.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-lg bg-muted/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">
                {summaryItems.length === 0
                  ? `Belum ada budget yang ditetapkan untuk periode ${formatMonthPeriodLabel(period)}.`
                  : "Tidak ada pos budget yang cocok dengan filter saat ini."}
              </p>
              {summaryItems.length === 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-4"
                  onClick={openCreateModal}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Buat Budget Bulan Ini
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Rekening</TableHead>
                  <TableHead className="text-right">Anggaran</TableHead>
                  <TableHead className="text-right">Realisasi</TableHead>
                  <TableHead className="min-w-[170px]">Progres</TableHead>
                  <TableHead className="text-right">Sisa / Over</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row) => {
                  const category = categoryMap.get(row.category_id);
                  const account = accountMap.get(row.account_id);
                  const isOver = row.status === "over";
                  const isWarning = row.status === "warning";
                  const clampedPercent = Math.min(row.percentage, 100);

                  return (
                    <TableRow
                      key={`${row.period}-${row.account_id}-${row.category_id}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{
                              backgroundColor: category?.color || "#4b5563",
                            }}
                          >
                            <MasterIcon iconName={category?.icon} />
                          </div>
                          <div>
                            <p className="font-medium">{row.category_name}</p>
                            {row.budgetRecord && (
                              <p className="text-[11px] font-mono text-muted-foreground">
                                {row.budgetRecord.id}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: account?.color || "#64748b",
                            }}
                          />
                          <span>{row.account_name}</span>
                        </div>
                      </TableCell>

                      <TableCell className="text-right font-medium whitespace-nowrap">
                        {formatCurrency(row.budget)}
                      </TableCell>

                      <TableCell className="text-right whitespace-nowrap">
                        {formatCurrency(row.actual)}
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={cn(
                                "font-mono font-semibold",
                                isOver
                                  ? "text-destructive"
                                  : isWarning
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-muted-foreground",
                              )}
                            >
                              {row.percentage}%
                            </span>
                            {isOver && (
                              <span className="flex items-center gap-1 text-[11px] font-medium text-destructive">
                                <AlertTriangle className="h-3 w-3" />
                                Over
                              </span>
                            )}
                          </div>
                          <Progress
                            value={clampedPercent}
                            className={cn(
                              "h-2",
                              isOver &&
                                "[&_[data-slot=progress-indicator]]:bg-destructive",
                              isWarning &&
                                "[&_[data-slot=progress-indicator]]:bg-amber-500",
                            )}
                          />
                        </div>
                      </TableCell>

                      <TableCell
                        className={cn(
                          "text-right font-semibold whitespace-nowrap",
                          isOver
                            ? "text-destructive"
                            : "text-emerald-600 dark:text-emerald-400",
                        )}
                      >
                        {row.remaining >= 0
                          ? formatCurrency(row.remaining)
                          : `-${formatCurrency(Math.abs(row.remaining))}`}
                      </TableCell>

                      <TableCell className="text-right">
                        {row.budgetRecord ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditModal(row.budgetRecord!)}
                              aria-label={`Edit budget ${row.category_name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                setDeleteTarget({
                                  record: row.budgetRecord!,
                                  categoryName: row.category_name,
                                  accountName: row.account_name,
                                })
                              }
                              aria-label={`Hapus budget ${row.category_name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            -
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit Budget */}
      <BudgetFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingBudget={editingBudget}
        defaultPeriod={period}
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
            <DialogTitle>Hapus Budget?</DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  Budget kategori{" "}
                  <span className="font-semibold text-foreground">
                    {deleteTarget.categoryName}
                  </span>{" "}
                  pada rekening{" "}
                  <span className="font-semibold text-foreground">
                    {deleteTarget.accountName}
                  </span>{" "}
                  untuk periode{" "}
                  <span className="font-semibold text-foreground">
                    {formatMonthPeriodLabel(
                      normalizeBudgetPeriod(deleteTarget.record.period),
                    )}
                  </span>{" "}
                  akan dihapus. Data transaksi pengeluaran tetap tersimpan.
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
