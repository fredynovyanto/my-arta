import {
  Banknote,
  CircleDollarSign,
  CreditCard,
  Landmark,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import type { AccountType, DashboardAccountBalance } from "@/types/api";

interface AccountsOverviewCardProps {
  accounts: DashboardAccountBalance[];
  onOpenAccounts?: () => void;
}

const TYPE_LABEL: Record<AccountType, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
  credit_card: "Kartu Kredit",
  investment: "Investasi",
  other: "Lainnya",
};

function AccountIcon({ type }: { type: AccountType }) {
  switch (type) {
    case "bank":
      return <Landmark className="h-4 w-4" />;
    case "cash":
      return <Banknote className="h-4 w-4" />;
    case "ewallet":
      return <Smartphone className="h-4 w-4" />;
    case "credit_card":
      return <CreditCard className="h-4 w-4" />;
    case "investment":
      return <TrendingUp className="h-4 w-4" />;
    default:
      return <CircleDollarSign className="h-4 w-4" />;
  }
}

export function AccountsOverviewCard({
  accounts,
  onOpenAccounts,
}: AccountsOverviewCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">Saldo Rekening</CardTitle>
        {onOpenAccounts && (
          <Button variant="ghost" size="sm" onClick={onOpenAccounts}>
            Lihat Semua
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {accounts.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada rekening aktif.
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: acc.color || "#0f172a" }}
                  >
                    <AccountIcon type={acc.type} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{acc.name}</p>
                    <Badge variant="secondary" className="text-[10px] mt-0.5">
                      {TYPE_LABEL[acc.type] ?? acc.type}
                    </Badge>
                  </div>
                </div>
                <span className="text-sm font-semibold shrink-0">
                  {formatCurrency(acc.balance)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
