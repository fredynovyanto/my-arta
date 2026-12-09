import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SummaryCards } from "@/components/dashboard/SummaryCards";

describe("SummaryCards", () => {
  it("menampilkan kelima metrik KPI beserta volume dan jumlah transfer", () => {
    render(
      <SummaryCards
        summary={{
          current_asset: 10000000,
          total_income: 5000000,
          total_expense: 2000000,
          cash_flow: 3000000,
        }}
        transferVolume={750000}
        transferCount={3}
      />,
    );

    expect(screen.getByText("Total Aset Saat Ini")).toBeInTheDocument();
    expect(screen.getByText("Total Pemasukan")).toBeInTheDocument();
    expect(screen.getByText("Total Pengeluaran")).toBeInTheDocument();
    expect(screen.getByText("Arus Kas Bersih")).toBeInTheDocument();
    expect(screen.getByText("Volume Transfer")).toBeInTheDocument();

    expect(screen.getByText("Surplus pada periode ini")).toBeInTheDocument();
    expect(screen.getByText("3 transfer pada periode ini")).toBeInTheDocument();
    expect(screen.getByText(/750\.000/)).toBeInTheDocument();
  });

  it("menampilkan keterangan defisit saat cash_flow bernilai negatif", () => {
    render(
      <SummaryCards
        summary={{
          current_asset: 1000000,
          total_income: 1000000,
          total_expense: 1500000,
          cash_flow: -500000,
        }}
      />,
    );

    expect(screen.getByText("Defisit pada periode ini")).toBeInTheDocument();
  });
});
