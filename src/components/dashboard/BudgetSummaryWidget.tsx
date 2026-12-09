import { AlertTriangle, PiggyBank } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardBudgetSummary } from "@/types/api";

interface BudgetSummaryWidgetProps {
  budgetSummary: DashboardBudgetSummary;
  onOpenBudgets?: () => void;
}

export function BudgetSummaryWidget({
  budgetSummary,
  onOpenBudgets,
}: BudgetSummaryWidgetProps) {
  const {
    period,
    total_budget,
    total_actual,
    total_remaining,
    percentage,
    items,
  } = budgetSummary;

  const isTotalOver = total_actual > total_budget;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <PiggyBank className="h-4 w-4 text-primary" />
            <span>Ringkasan Budget ({period})</span>
          </CardTitle>
          <CardDescription>
            Perbandingan rencana anggaran dan realisasi pengeluaran aktual
          </CardDescription>
        </div>

        {onOpenBudgets && (
          <Button variant="outline" size="sm" onClick={onOpenBudgets}>
            Kelola Budget
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-5">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada budget yang ditetapkan untuk periode{" "}
            <span className="font-medium text-foreground">{period}</span>.
          </div>
        ) : (
          <>
            {/* Ringkasan Agregat */}
            <div className="rounded-lg border bg-muted/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium">
                  Terpakai {formatCurrency(total_actual)} dari{" "}
                  {formatCurrency(total_budget)}
                </span>
                <Badge
                  variant={isTotalOver ? "destructive" : "secondary"}
                  className="font-mono"
                >
                  {percentage}%
                </Badge>
              </div>

              <Progress
                value={Math.min(percentage, 100)}
                className={cn(
                  "h-2.5",
                  isTotalOver &&
                    "[&_[data-slot=progress-indicator]]:bg-destructive",
                )}
              />

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {total_remaining >= 0
                    ? "Sisa anggaran:"
                    : "Melebihi anggaran:"}
                </span>
                <span
                  className={cn(
                    "font-semibold",
                    total_remaining < 0
                      ? "text-destructive"
                      : "text-foreground",
                  )}
                >
                  {formatCurrency(Math.abs(total_remaining))}
                </span>
              </div>
            </div>

            {/* Daftar Item Budget */}
            <div className="space-y-4">
              {items.map((item) => {
                const isOver = item.actual > item.budget;
                const isWarning = !isOver && item.percentage >= 80;
                const clampedPercent = Math.min(item.percentage, 100);

                return (
                  <div
                    key={`${item.account_id}-${item.category_id}`}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium truncate">
                          {item.category_name}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[11px] shrink-0"
                        >
                          {item.account_name}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isOver && (
                          <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                        )}
                        <span
                          className={cn(
                            "text-xs font-semibold font-mono",
                            isOver
                              ? "text-destructive"
                              : isWarning
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground",
                          )}
                        >
                          {item.percentage}%
                        </span>
                      </div>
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

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {formatCurrency(item.actual)} /{" "}
                        {formatCurrency(item.budget)}
                      </span>
                      <span
                        className={cn(
                          isOver ? "text-destructive font-medium" : "",
                        )}
                      >
                        {item.remaining >= 0
                          ? `Sisa ${formatCurrency(item.remaining)}`
                          : `Over ${formatCurrency(Math.abs(item.remaining))}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
