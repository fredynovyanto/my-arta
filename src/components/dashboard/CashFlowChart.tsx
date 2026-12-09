import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency, formatDateDisplay } from "@/lib/format";
import type { TrendPoint } from "@/types/api";

interface CashFlowChartProps {
  incomeTrend: TrendPoint[];
  expenseTrend: TrendPoint[];
}

interface CombinedDay {
  date: string;
  income: number;
  expense: number;
}

export function CashFlowChart({
  incomeTrend,
  expenseTrend,
}: CashFlowChartProps) {
  const { days, maxVal } = useMemo(() => {
    const map = new Map<string, CombinedDay>();

    incomeTrend.forEach((pt) => {
      const existing = map.get(pt.date) ?? {
        date: pt.date,
        income: 0,
        expense: 0,
      };
      existing.income += pt.total;
      map.set(pt.date, existing);
    });

    expenseTrend.forEach((pt) => {
      const existing = map.get(pt.date) ?? {
        date: pt.date,
        income: 0,
        expense: 0,
      };
      existing.expense += pt.total;
      map.set(pt.date, existing);
    });

    const sorted = Array.from(map.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    const peak = sorted.reduce(
      (max, d) => Math.max(max, d.income, d.expense),
      0,
    );

    return { days: sorted, maxVal: peak || 1 };
  }, [incomeTrend, expenseTrend]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-primary" />
            <span>Tren Arus Kas Harian</span>
          </CardTitle>
          <CardDescription>
            Perbandingan harian pemasukan dan pengeluaran
          </CardDescription>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
            <span className="text-muted-foreground">Pemasukan</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
            <span className="text-muted-foreground">Pengeluaran</span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {days.length === 0 ? (
          <div className="flex h-52 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Belum ada transaksi pada rentang tanggal ini.
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex h-52 min-w-[360px] items-end gap-2 border-b pt-4">
              {days.map((day) => {
                const incomeHeight = Math.round((day.income / maxVal) * 100);
                const expenseHeight = Math.round((day.expense / maxVal) * 100);
                const shortLabel = day.date.slice(8, 10);

                return (
                  <div
                    key={day.date}
                    className="group relative flex-1 min-w-[28px] h-full flex flex-col justify-end items-center"
                    title={`${formatDateDisplay(day.date)}\nPemasukan: ${formatCurrency(day.income)}\nPengeluaran: ${formatCurrency(day.expense)}`}
                  >
                    <div className="flex items-end justify-center gap-1 w-full h-40 px-0.5">
                      <div
                        className="w-full max-w-[14px] rounded-t-sm bg-emerald-500/85 group-hover:bg-emerald-500 transition-all"
                        style={{
                          height:
                            day.income > 0
                              ? `${Math.max(incomeHeight, 4)}%`
                              : "0%",
                        }}
                      />
                      <div
                        className="w-full max-w-[14px] rounded-t-sm bg-rose-500/85 group-hover:bg-rose-500 transition-all"
                        style={{
                          height:
                            day.expense > 0
                              ? `${Math.max(expenseHeight, 4)}%`
                              : "0%",
                        }}
                      />
                    </div>
                    <span className="mt-1.5 text-[11px] text-muted-foreground font-mono">
                      {shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
