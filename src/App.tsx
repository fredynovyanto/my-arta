import { lazy, Suspense, useState } from "react";
import { AppLayout, type NavKey } from "@/components/layout/AppLayout";
import { Toaster } from "@/components/ui/sonner";
import { DashboardPage } from "@/pages/DashboardPage";

// Halaman lain dimuat hanya saat tab/menu dibuka
const TransactionsPage = lazy(() =>
  import("@/pages/TransactionsPage").then((m) => ({
    default: m.TransactionsPage,
  })),
);
const BudgetsPage = lazy(() =>
  import("@/pages/BudgetsPage").then((m) => ({ default: m.BudgetsPage })),
);
const AccountsPage = lazy(() =>
  import("@/pages/AccountsPage").then((m) => ({ default: m.AccountsPage })),
);
const CategoriesPage = lazy(() =>
  import("@/pages/CategoriesPage").then((m) => ({
    default: m.CategoriesPage,
  })),
);

function PageFallback() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 rounded-md bg-muted/60 animate-pulse" />
      <div className="h-64 rounded-xl bg-muted/60 animate-pulse" />
    </div>
  );
}

export function App() {
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");

  const renderPage = () => {
    switch (activeNav) {
      case "dashboard":
        return <DashboardPage onNavigate={setActiveNav} />;
      case "transactions":
        return <TransactionsPage />;
      case "budgets":
        return <BudgetsPage />;
      case "accounts":
        return <AccountsPage />;
      case "categories":
        return <CategoriesPage />;
    }
  };

  return (
    <>
      <AppLayout activeNav={activeNav} onNavigate={setActiveNav}>
        <Suspense fallback={<PageFallback />}>{renderPage()}</Suspense>
      </AppLayout>
      <Toaster richColors position="top-right" />
    </>
  );
}

export default App;
