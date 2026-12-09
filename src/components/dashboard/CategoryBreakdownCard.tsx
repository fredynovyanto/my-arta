import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import type { CategoryAggregate } from "@/types/api";

interface CategoryBreakdownCardProps {
  title: string;
  emptyMessage: string;
  items: CategoryAggregate[];
}

export function CategoryBreakdownCard({
  title,
  emptyMessage,
  items,
}: CategoryBreakdownCardProps) {
  const grandTotal = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((item) => {
              const share =
                grandTotal > 0
                  ? Math.round((item.total / grandTotal) * 1000) / 10
                  : 0;
              const dotColor = item.color || "#64748b";

              return (
                <div key={item.category_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="font-medium truncate">
                        {item.category_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground font-mono">
                        {share}%
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(share, 100)}%`,
                        backgroundColor: dotColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
