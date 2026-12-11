import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiClientError } from "@/lib/api-client";
import { getCurrentPeriod, toDateInputValue } from "@/lib/format";
import { budgetService } from "@/services/budget.service";
import type { Account, Budget, Category } from "@/types/api";
import { CurrencyInput } from "@/components/common/CurrencyInput";

interface BudgetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingBudget: Budget | null;
  defaultPeriod: string;
  accounts: Account[];
  categories: Category[];
  onSaved: () => void;
}

interface BudgetFormBodyProps {
  editingBudget: Budget | null;
  defaultPeriod: string;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

interface BudgetFormState {
  period: string;
  account_id: string;
  category_id: string;
  amount: string;
}

function normalizePeriodValue(value?: string): string {
  if (!value) return getCurrentPeriod();
  if (/^\d{4}-\d{2}$/.test(value)) return value;
  const normalized = toDateInputValue(value);
  return normalized ? normalized.slice(0, 7) : getCurrentPeriod();
}

function BudgetFormBody({
  editingBudget,
  defaultPeriod,
  accounts,
  categories,
  onClose,
  onSaved,
}: BudgetFormBodyProps) {
  const isEditing = Boolean(editingBudget);

  const availableAccounts = useMemo(
    () =>
      accounts.filter(
        (acc) => acc.is_active || acc.id === editingBudget?.account_id,
      ),
    [accounts, editingBudget],
  );

  // Backend mewajibkan kategori budget bertipe "expense"
  const expenseCategories = useMemo(
    () =>
      categories.filter(
        (cat) =>
          cat.type === "expense" &&
          (cat.is_active || cat.id === editingBudget?.category_id),
      ),
    [categories, editingBudget],
  );

  const [form, setForm] = useState<BudgetFormState>(() => {
    if (editingBudget) {
      return {
        period: normalizePeriodValue(editingBudget.period),
        account_id: editingBudget.account_id,
        category_id: editingBudget.category_id,
        amount: String(editingBudget.amount ?? ""),
      };
    }

    return {
      period: defaultPeriod || getCurrentPeriod(),
      account_id: availableAccounts[0]?.id ?? "",
      category_id: expenseCategories[0]?.id ?? "",
      amount: "",
    };
  });
  const [submitting, setSubmitting] = useState(false);
  const selectedAccountName = useMemo(
    () => availableAccounts.find((acc) => acc.id === form.account_id)?.name,
    [availableAccounts, form.account_id],
  );

  const selectedCategoryName = useMemo(
    () => expenseCategories.find((cat) => cat.id === form.category_id)?.name,
    [expenseCategories, form.category_id],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!/^\d{4}-\d{2}$/.test(form.period)) {
      toast.error("Periode harus berformat YYYY-MM.");
      return;
    }

    if (!form.account_id) {
      toast.error("Pilih rekening terlebih dahulu.");
      return;
    }

    if (!form.category_id) {
      toast.error("Pilih kategori pengeluaran terlebih dahulu.");
      return;
    }

    const amount = Number(form.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error("Nominal budget harus lebih besar dari 0.");
      return;
    }

    setSubmitting(true);

    try {
      if (editingBudget) {
        await budgetService.update({
          id: editingBudget.id,
          period: form.period,
          account_id: form.account_id,
          category_id: form.category_id,
          amount,
        });
        toast.success("Budget berhasil diperbarui.");
      } else {
        await budgetService.create({
          period: form.period,
          account_id: form.account_id,
          category_id: form.category_id,
          amount,
        });
        toast.success("Budget baru berhasil ditambahkan.");
      }

      onClose();
      onSaved();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menyimpan budget.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{isEditing ? "Edit Budget" : "Tambah Budget"}</DialogTitle>
        <DialogDescription>
          Tetapkan batas pengeluaran per kombinasi bulan, rekening, dan kategori
          pengeluaran.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="budget-period">Periode Bulan</Label>
          <Input
            id="budget-period"
            type="month"
            value={form.period}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, period: e.target.value }))
            }
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Rekening</Label>
          {availableAccounts.length === 0 ? (
            <p className="rounded-md border border-dashed p-2.5 text-xs text-muted-foreground">
              Belum ada rekening aktif. Tambahkan rekening terlebih dahulu.
            </p>
          ) : (
            <Select
              value={form.account_id}
              onValueChange={(val) => {
                if (val) setForm((prev) => ({ ...prev, account_id: val }));
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih rekening">
                  {selectedAccountName || (
                    <span className="text-muted-foreground">
                      Pilih rekening
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availableAccounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}
                    {!acc.is_active ? " (Nonaktif)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="space-y-2">
          <Label>Kategori Pengeluaran</Label>
          {expenseCategories.length === 0 ? (
            <p className="rounded-md border border-dashed p-2.5 text-xs text-muted-foreground">
              Belum ada kategori pengeluaran aktif.
            </p>
          ) : (
            <Select
              value={form.category_id}
              onValueChange={(val) => {
                if (val) setForm((prev) => ({ ...prev, category_id: val }));
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih kategori pengeluaran">
                  {selectedCategoryName || (
                    <span className="text-muted-foreground">
                      Pilih kategori pengeluaran
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.is_active ? " (Nonaktif)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="budget-amount">Nominal Budget (Rp)</Label>
          <CurrencyInput
            id="budget-amount"
            placeholder="Contoh: 1.500.000"
            value={form.amount}
            onValueChange={(val) =>
              setForm((prev) => ({ ...prev, amount: val }))
            }
            required
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={
            submitting ||
            availableAccounts.length === 0 ||
            expenseCategories.length === 0
          }
        >
          {submitting
            ? "Menyimpan..."
            : isEditing
              ? "Simpan Perubahan"
              : "Tambah Budget"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BudgetFormDialog({
  open,
  onOpenChange,
  editingBudget,
  defaultPeriod,
  accounts,
  categories,
  onSaved,
}: BudgetFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && (
          <BudgetFormBody
            key={editingBudget ? editingBudget.id : `new-${defaultPeriod}`}
            editingBudget={editingBudget}
            defaultPeriod={defaultPeriod}
            accounts={accounts}
            categories={categories}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
