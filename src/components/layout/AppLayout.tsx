import { useEffect, type ReactNode } from "react";
import {
  ArrowLeftRight,
  LayoutDashboard,
  PiggyBank,
  Tags,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavKey =
  | "dashboard"
  | "transactions"
  | "budgets"
  | "accounts"
  | "categories";

interface NavItem {
  key: NavKey;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "accounts", label: "Rekening", icon: Wallet },
  { key: "transactions", label: "Transaksi", icon: ArrowLeftRight },
  { key: "budgets", label: "Budget", icon: PiggyBank },
  { key: "categories", label: "Kategori", icon: Tags },
];

interface AppLayoutProps {
  activeNav: NavKey;
  onNavigate: (key: NavKey) => void;
  children: ReactNode;
}

export function AppLayout({ activeNav, onNavigate, children }: AppLayoutProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeNav]);

  return (
    <>
      <div className="min-h-screen bg-muted/30 text-foreground flex overflow-x-clip">
        {/* Sidebar Desktop */}
        <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r bg-background">
          <div className="flex h-16 items-center gap-2.5 border-b px-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
              M
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight leading-none">
                My Arta
              </span>
              <span className="text-[11px] text-muted-foreground mt-0.5">
                Personal Finance
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-4">
            <nav className="flex flex-col gap-1 px-3 py-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.key;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onNavigate(item.key)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t p-4 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Google Sheets API</p>
            <p className="mt-0.5">Sync aktif ke Spreadsheet</p>
          </div>
        </aside>

        {/* Main Area */}
        <div className="flex-1 flex flex-col md:pl-64 min-w-0">
          <main className="flex-1 p-4 pb-24 md:p-6 md:pb-8 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Floating Bottom Navigation (Mobile Only) */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md transform-gpu md:hidden"
      >
        <div className="grid grid-cols-5 items-center rounded-full border border-border/80 bg-background/95 p-1.5 shadow-lg shadow-black/10 backdrop-blur-md">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                title={item.label}
                className="flex items-center justify-center py-0.5"
              >
                <span
                  className={cn(
                    "flex h-10 w-12 items-center justify-center rounded-full transition-colors duration-200",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground active:scale-95",
                  )}
                >
                  <Icon
                    className={cn("h-5 w-5", isActive && "stroke-[2.25]")}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
