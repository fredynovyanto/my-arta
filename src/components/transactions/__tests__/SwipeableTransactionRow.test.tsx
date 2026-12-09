import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SwipeableTransactionRow } from "@/components/transactions/SwipeableTransactionRow";
import type { UnifiedTransaction } from "@/lib/transaction-helpers";
import type { Account, Category } from "@/types/api";

const mockExpense: UnifiedTransaction = {
  kind: "expense",
  id: "EXP000001",
  date: "2026-12-09",
  amount: 45000,
  note: "Nasi Padang",
  created_at: "2026-12-09 12:00:00",
  account_id: "ACC000001",
  category_id: "CAT000001",
};

const mockAccount: Account = {
  id: "ACC000001",
  name: "BCA Utama",
  type: "bank",
  opening_balance: 1000000,
  current_balance: 955000,
  icon: "landmark",
  color: "#2563eb",
  is_active: true,
  created_at: "",
  updated_at: "",
  deleted_at: "",
};

const mockCategory: Category = {
  id: "CAT000001",
  name: "Makan",
  type: "expense",
  icon: "utensils",
  color: "#e11d48",
  is_active: true,
  created_at: "",
};

describe("SwipeableTransactionRow", () => {
  it("merender catatan, kategori, rekening, dan nominal pengeluaran", () => {
    render(
      <SwipeableTransactionRow
        tx={mockExpense}
        account={mockAccount}
        category={mockCategory}
        isOpen={false}
        onOpenChange={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Nasi Padang")).toBeInTheDocument();
    expect(screen.getByText("Makan")).toBeInTheDocument();
    expect(screen.getByText("BCA Utama")).toBeInTheDocument();
    expect(screen.getByText(/-Rp\s*45\.000/)).toBeInTheDocument();
  });

  it("memanggil onOpenChange(true) saat digeser ke kiri melewati threshold", () => {
    const onOpenChange = vi.fn();

    render(
      <SwipeableTransactionRow
        tx={mockExpense}
        account={mockAccount}
        category={mockCategory}
        isOpen={false}
        onOpenChange={onOpenChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const row = screen.getByRole("group");
    fireEvent.pointerDown(row, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 200,
      clientY: 20,
    });
    fireEvent.pointerMove(row, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 120,
      clientY: 22,
    });
    fireEvent.pointerUp(row, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 120,
      clientY: 22,
    });

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("membuka dan menutup aksi via keyboard ArrowLeft dan Escape", () => {
    const onOpenChange = vi.fn();

    const { rerender } = render(
      <SwipeableTransactionRow
        tx={mockExpense}
        account={mockAccount}
        category={mockCategory}
        isOpen={false}
        onOpenChange={onOpenChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const row = screen.getByRole("group");
    fireEvent.keyDown(row, { key: "ArrowLeft" });
    expect(onOpenChange).toHaveBeenCalledWith(true);

    rerender(
      <SwipeableTransactionRow
        tx={mockExpense}
        account={mockAccount}
        category={mockCategory}
        isOpen={true}
        onOpenChange={onOpenChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.keyDown(row, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("memanggil onEdit dan onDelete serta menutup row saat tombol diklik", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <SwipeableTransactionRow
        tx={mockExpense}
        account={mockAccount}
        category={mockCategory}
        isOpen={true}
        onOpenChange={onOpenChange}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Edit transaksi EXP000001" }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onEdit).toHaveBeenCalledWith(mockExpense);

    await user.click(
      screen.getByRole("button", { name: "Hapus transaksi EXP000001" }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onDelete).toHaveBeenCalledWith(mockExpense);
  });
});
