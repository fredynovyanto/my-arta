import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { AccountsOverviewCard } from "@/components/dashboard/AccountsOverviewCard";
import { BudgetSummaryWidget } from "@/components/dashboard/BudgetSummaryWidget";
import { CashFlowChart } from "@/components/dashboard/CashFlowChart";
import { CategoryBreakdownCard } from "@/components/dashboard/CategoryBreakdownCard";
import { SummaryCards } from "@/components/dashboard/SummaryCards";
import type { NavKey } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiClientError } from "@/lib/api-client";
import {
  getCurrentPeriod,
  getMonthDateRange,
  toDateInputValue,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { dashboardService } from "@/services/dashboard.service";
import { transferService } from "@/services/transaction.service";
import type { DashboardData, Transfer } from "@/types/api";

interface DashboardPageProps {
  onNavigate: (key: NavKey) => void;
}

function shiftPeriod(period: string, deltaMonths: number): string {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatPeriodLabel(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [period, setPeriod] = useState<string>(() => getCurrentPeriod());
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState<DashboardData | null>(() => {
    const current = getCurrentPeriod();
    const { start_date, end_date } = getMonthDateRange(current);
    return dashboardService.getCached(start_date, end_date, current);
  });
  const [transfers, setTransfers] = useState<Transfer[]>(
    () => transferService.getCached() ?? [],
  );
  const [loading, setLoading] = useState<boolean>(() => {
    const current = getCurrentPeriod();
    const { start_date, end_date } = getMonthDateRange(current);
    return !dashboardService.getCached(start_date, end_date, current);
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const { start_date, end_date } = getMonthDateRange(period);

    Promise.all([
      dashboardService.getSummary(start_date, end_date, period),
      transferService.getAll(),
    ])
      .then(([summaryData, transferList]) => {
        if (cancelled) return;
        setData(summaryData);
        setTransfers(transferList);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : "Gagal memuat data dashboard.";
        setError(message);
        if (reloadTick > 0) {
          toast.error(message);
        }
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period, reloadTick]);

  const { transferVolume, transferCount } = useMemo(() => {
    let volume = 0;
    let count = 0;

    transfers.forEach((trf) => {
      if (toDateInputValue(trf.date).startsWith(period)) {
        volume += Number(trf.amount || 0);
        count += 1;
      }
    });

    return { transferVolume: volume, transferCount: count };
  }, [transfers, period]);

  const handlePeriodChange = (deltaMonths: number) => {
    const nextPeriod = shiftPeriod(period, deltaMonths);
    const { start_date, end_date } = getMonthDateRange(nextPeriod);
    const cached = dashboardService.getCached(start_date, end_date, nextPeriod);

    setPeriod(nextPeriod);
    setData(cached);
    setLoading(!cached);
    setError(null);
  };

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan aset, arus kas, dan pencapaian budget bulanan
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            <span className="min-w-[130px] text-center text-sm font-medium px-2">
              {formatPeriodLabel(period)}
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
            aria-label="Muat ulang dashboard"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* State Error */}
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

      {/* State Loading Skeleton */}
      {loading && !data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-xl border bg-card animate-pulse"
              />
            ))}
          </div>
          <div className="h-52 rounded-xl border bg-card animate-pulse lg:hidden" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 h-72 rounded-xl border bg-card animate-pulse" />
            <div className="h-72 rounded-xl border bg-card animate-pulse" />
          </div>
        </div>
      )}

      {/* Konten Utama */}
      {data && (
        <div className={cn("space-y-6", loading && "opacity-60")}>
          <SummaryCards
            summary={data.summary}
            transferVolume={transferVolume}
            transferCount={transferCount}
          />

          {/* Mobile Only: Saldo Rekening di atas Tren Arus Kas & Ringkasan Budget */}
          <div className="lg:hidden">
            <AccountsOverviewCard
              accounts={data.accounts}
              onOpenAccounts={() => onNavigate("accounts")}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 min-w-0 space-y-6">
              <CashFlowChart
                incomeTrend={data.income_trend}
                expenseTrend={data.expense_trend}
              />
              <BudgetSummaryWidget
                budgetSummary={data.budget_summary}
                onOpenBudgets={() => onNavigate("budgets")}
              />
            </div>

            <div className="min-w-0 space-y-6">
              {/* Desktop Only: Saldo Rekening tetap di kolom kanan */}
              <div className="hidden lg:block">
                <AccountsOverviewCard
                  accounts={data.accounts}
                  onOpenAccounts={() => onNavigate("accounts")}
                />
              </div>

              <CategoryBreakdownCard
                title="Pengeluaran per Kategori"
                emptyMessage="Belum ada pengeluaran di periode ini."
                items={data.expense_by_category}
              />
              <CategoryBreakdownCard
                title="Pemasukan per Kategori"
                emptyMessage="Belum ada pemasukan di periode ini."
                items={data.income_by_category}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
