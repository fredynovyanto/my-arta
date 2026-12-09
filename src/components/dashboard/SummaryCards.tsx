import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Scale,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardData } from "@/types/api";

interface SummaryCardsProps {
  summary: DashboardData["summary"];
  transferVolume?: number;
  transferCount?: number;
}

export function SummaryCards({
  summary,
  transferVolume = 0,
  transferCount = 0,
}: SummaryCardsProps) {
  const isPositiveCashFlow = summary.cash_flow >= 0;

  const cards = [
    {
      title: "Total Aset Saat Ini",
      value: formatCurrency(summary.current_asset),
      subtitle: "Akumulasi saldo seluruh rekening aktif",
      icon: Wallet,
      iconClass: "text-blue-600 bg-blue-500/10",
      valueClass: "text-foreground",
    },
    {
      title: "Total Pemasukan",
      value: formatCurrency(summary.total_income),
      subtitle: "Pemasukan pada periode terpilih",
      icon: ArrowDownLeft,
      iconClass: "text-emerald-600 bg-emerald-500/10",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Total Pengeluaran",
      value: formatCurrency(summary.total_expense),
      subtitle: "Pengeluaran pada periode terpilih",
      icon: ArrowUpRight,
      iconClass: "text-rose-600 bg-rose-500/10",
      valueClass: "text-rose-600 dark:text-rose-400",
    },
    {
      title: "Arus Kas Bersih",
      value: `${isPositiveCashFlow ? "+" : ""}${formatCurrency(summary.cash_flow)}`,
      subtitle: isPositiveCashFlow
        ? "Surplus pada periode ini"
        : "Defisit pada periode ini",
      icon: Scale,
      iconClass: isPositiveCashFlow
        ? "text-emerald-600 bg-emerald-500/10"
        : "text-rose-600 bg-rose-500/10",
      valueClass: isPositiveCashFlow
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
    },
    {
      title: "Volume Transfer",
      value: formatCurrency(transferVolume),
      subtitle: `${transferCount} transfer pada periode ini`,
      icon: ArrowLeftRight,
      iconClass: "text-indigo-600 bg-indigo-500/10",
      valueClass: "text-foreground",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={cn("rounded-md p-2", card.iconClass)}>
                <Icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div
                className={cn(
                  "text-2xl xl:text-xl 2xl:text-2xl font-bold tracking-tight",
                  card.valueClass,
                )}
              >
                {card.value}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {card.subtitle}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
