import { useMemo, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { formatCurrency, toDateInputValue } from "@/lib/format";
import {
  TRANSACTION_KIND_LABEL,
  type TransactionKind,
  type UnifiedTransaction,
} from "@/lib/transaction-helpers";
import { cn } from "@/lib/utils";
import {
  expenseService,
  incomeService,
  transferService,
} from "@/services/transaction.service";
import type { Account, Category } from "@/types/api";

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: UnifiedTransaction | null;
  defaultKind?: TransactionKind;
  accounts: Account[];
  categories: Category[];
  onSaved: () => void;
}

interface FormBodyProps {
  editingItem: UnifiedTransaction | null;
  defaultKind: TransactionKind;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

function TransactionFormBody({
  editingItem,
  defaultKind,
  accounts,
  categories,
  onClose,
  onSaved,
}: FormBodyProps) {
  const isEditing = Boolean(editingItem);

  const initialKind: TransactionKind = editingItem?.kind ?? defaultKind;

  const activeAccounts = useMemo(
    () => accounts.filter((acc) => acc.is_active),
    [accounts],
  );

  const defaultAccountId = activeAccounts[0]?.id ?? accounts[0]?.id ?? "";
  const defaultSecondAccountId =
    activeAccounts[1]?.id ??
    accounts.find((a) => a.id !== defaultAccountId)?.id ??
    "";

  const getFirstCategoryId = (targetKind: "expense" | "income"): string => {
    const activeMatch = categories.find(
      (cat) => cat.is_active && cat.type === targetKind,
    );
    if (activeMatch) return activeMatch.id;
    return categories.find((cat) => cat.type === targetKind)?.id ?? "";
  };

  const [kind, setKind] = useState<TransactionKind>(initialKind);
  const [date, setDate] = useState<string>(() =>
    editingItem?.date ? editingItem.date : toDateInputValue(new Date()),
  );
  const [amount, setAmount] = useState<string>(() =>
    editingItem ? String(editingItem.amount) : "",
  );
  const [accountId, setAccountId] = useState<string>(
    () => editingItem?.account_id || defaultAccountId,
  );
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (editingItem?.category_id) return editingItem.category_id;
    return initialKind === "transfer" ? "" : getFirstCategoryId(initialKind);
  });
  const [fromAccountId, setFromAccountId] = useState<string>(
    () => editingItem?.from_account_id || defaultAccountId,
  );
  const [toAccountId, setToAccountId] = useState<string>(
    () => editingItem?.to_account_id || defaultSecondAccountId,
  );
  const [note, setNote] = useState<string>(() => editingItem?.note ?? "");
  const [submitting, setSubmitting] = useState(false);

  // Tampilkan rekening aktif, tetapi tetap pertahankan rekening lama jika sedang edit data nonaktif
  const selectableAccounts = useMemo(() => {
    const selectedIds = new Set(
      [accountId, fromAccountId, toAccountId].filter(Boolean),
    );
    return accounts.filter((acc) => acc.is_active || selectedIds.has(acc.id));
  }, [accounts, accountId, fromAccountId, toAccountId]);

  // Filter kategori sesuai tipe (expense / income)
  const selectableCategories = useMemo(() => {
    if (kind === "transfer") return [];
    return categories.filter(
      (cat) => cat.type === kind && (cat.is_active || cat.id === categoryId),
    );
  }, [categories, kind, categoryId]);

  const accountNameById = useMemo(
    () => new Map(selectableAccounts.map((acc) => [acc.id, acc.name])),
    [selectableAccounts],
  );

  const categoryNameById = useMemo(
    () => new Map(selectableCategories.map((cat) => [cat.id, cat.name])),
    [selectableCategories],
  );

  const handleKindChange = (nextKind: TransactionKind) => {
    if (isEditing) return;
    setKind(nextKind);
    if (nextKind !== "transfer") {
      setCategoryId(getFirstCategoryId(nextKind));
      if (!accountId) setAccountId(defaultAccountId);
    } else {
      if (!fromAccountId) setFromAccountId(defaultAccountId);
      if (!toAccountId || toAccountId === fromAccountId) {
        setToAccountId(
          activeAccounts.find(
            (a) => a.id !== (fromAccountId || defaultAccountId),
          )?.id ?? "",
        );
      }
    }
  };

  const handleSwapTransferAccounts = () => {
    setFromAccountId(toAccountId);
    setToAccountId(fromAccountId);
  };

  const parsedAmount = Number(amount);
  const isSameTransferAccount =
    kind === "transfer" &&
    Boolean(fromAccountId) &&
    fromAccountId === toAccountId;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!date) {
      toast.error("Tanggal transaksi wajib diisi.");
      return;
    }

    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Nominal harus lebih dari 0.");
      return;
    }

    if (kind === "transfer") {
      if (!fromAccountId || !toAccountId) {
        toast.error("Rekening sumber dan tujuan wajib dipilih.");
        return;
      }
      if (fromAccountId === toAccountId) {
        toast.error("Rekening sumber dan tujuan tidak boleh sama.");
        return;
      }
    } else {
      if (!accountId) {
        toast.error("Rekening wajib dipilih.");
        return;
      }
      if (!categoryId) {
        toast.error("Kategori wajib dipilih.");
        return;
      }
    }

    setSubmitting(true);

    try {
      const trimmedNote = note.trim();

      if (kind === "income") {
        if (editingItem) {
          await incomeService.update({
            id: editingItem.id,
            date,
            account_id: accountId,
            category_id: categoryId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Pemasukan berhasil diperbarui.");
        } else {
          await incomeService.create({
            date,
            account_id: accountId,
            category_id: categoryId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Pemasukan berhasil dicatat.");
        }
      } else if (kind === "expense") {
        if (editingItem) {
          await expenseService.update({
            id: editingItem.id,
            date,
            account_id: accountId,
            category_id: categoryId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Pengeluaran berhasil diperbarui.");
        } else {
          await expenseService.create({
            date,
            account_id: accountId,
            category_id: categoryId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Pengeluaran berhasil dicatat.");
        }
      } else {
        if (editingItem) {
          await transferService.update({
            id: editingItem.id,
            date,
            from_account_id: fromAccountId,
            to_account_id: toAccountId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Transfer berhasil diperbarui.");
        } else {
          await transferService.create({
            date,
            from_account_id: fromAccountId,
            to_account_id: toAccountId,
            amount: parsedAmount,
            note: trimmedNote,
          });
          toast.success("Transfer antar rekening berhasil dicatat.");
        }
      }

      onClose();
      onSaved();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menyimpan transaksi.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const kindTabs: Array<{
    value: TransactionKind;
    label: string;
    icon: typeof ArrowUpRight;
    activeClass: string;
  }> = [
    {
      value: "expense",
      label: "Pengeluaran",
      icon: ArrowUpRight,
      activeClass: "bg-rose-600 text-white shadow-xs",
    },
    {
      value: "income",
      label: "Pemasukan",
      icon: ArrowDownLeft,
      activeClass: "bg-emerald-600 text-white shadow-xs",
    },
    {
      value: "transfer",
      label: "Transfer",
      icon: ArrowLeftRight,
      activeClass: "bg-primary text-primary-foreground shadow-xs",
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <span>{isEditing ? "Edit Transaksi" : "Catat Transaksi"}</span>
          {isEditing && (
            <Badge variant="secondary">{TRANSACTION_KIND_LABEL[kind]}</Badge>
          )}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Perubahan nominal atau rekening otomatis menyesuaikan saldo terkait."
            : "Pilih jenis transaksi lalu lengkapi detailnya di bawah ini."}
        </DialogDescription>
      </DialogHeader>

      {/* Switcher Jenis Transaksi (aktif saat tambah baru) */}
      {!isEditing && (
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {kindTabs.map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleKindChange(tab.value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium transition-colors",
                  active
                    ? tab.activeClass
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-4">
        {/* Tanggal & Nominal */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="tx-date">Tanggal</Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tx-amount">Nominal (Rp)</Label>
            <Input
              id="tx-amount"
              type="number"
              min={1}
              step="1"
              placeholder="Contoh: 50000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {amount && !Number.isNaN(parsedAmount) && parsedAmount > 0 && (
              <p className="text-[11px] text-muted-foreground">
                {formatCurrency(parsedAmount)}
              </p>
            )}
          </div>
        </div>

        {/* Field Rekening & Kategori (Income / Expense) */}
        {kind !== "transfer" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Rekening</Label>
              <Select
                value={accountId}
                onValueChange={(val) => {
                  if (val) setAccountId(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih rekening">
                    {accountNameById.get(accountId) || (
                      <span className="text-muted-foreground">
                        Pilih rekening
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {selectableAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({formatCurrency(acc.current_balance)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectableAccounts.length === 0 && (
                <p className="text-xs text-destructive">
                  Belum ada rekening aktif. Tambahkan di menu Rekening.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Kategori</Label>
              <Select
                value={categoryId}
                onValueChange={(val) => {
                  if (val) setCategoryId(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih kategori">
                    {categoryNameById.get(categoryId) || (
                      <span className="text-muted-foreground">
                        Pilih kategori
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {selectableCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectableCategories.length === 0 && (
                <p className="text-xs text-destructive">
                  Belum ada kategori{" "}
                  {kind === "expense" ? "pengeluaran" : "pemasukan"}.
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Field Dari & Ke Rekening (Transfer) */
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div className="space-y-2">
                <Label>Dari Rekening</Label>
                <Select
                  value={fromAccountId}
                  onValueChange={(val) => {
                    if (val) setFromAccountId(val);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Rekening sumber">
                      {accountNameById.get(fromAccountId) || (
                        <span className="text-muted-foreground">
                          Rekening sumber
                        </span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {selectableAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.current_balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                className="mx-auto"
                onClick={handleSwapTransferAccounts}
                title="Tukar rekening asal dan tujuan"
                aria-label="Tukar rekening asal dan tujuan"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </Button>

              <div className="space-y-2">
                <Label>Ke Rekening</Label>
                <Select
                  value={toAccountId}
                  onValueChange={(val) => {
                    if (val) setToAccountId(val);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Rekening tujuan">
                      {accountNameById.get(toAccountId) || (
                        <span className="text-muted-foreground">
                          Rekening tujuan
                        </span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {selectableAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.current_balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectableAccounts.length < 2 && (
              <p className="text-xs text-destructive">
                Minimal diperlukan 2 rekening aktif untuk melakukan transfer.
              </p>
            )}
            {isSameTransferAccount && (
              <p className="text-xs text-destructive">
                Rekening sumber dan tujuan tidak boleh sama.
              </p>
            )}
          </div>
        )}

        {/* Catatan */}
        <div className="space-y-2">
          <Label htmlFor="tx-note">Catatan (Opsional)</Label>
          <textarea
            id="tx-note"
            rows={2}
            placeholder="Contoh: Makan siang, Gaji bulanan, Top up e-wallet..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="flex min-h-[68px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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
        <Button type="submit" disabled={submitting || isSameTransferAccount}>
          {submitting
            ? "Menyimpan..."
            : isEditing
              ? "Simpan Perubahan"
              : "Simpan Transaksi"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  editingItem,
  defaultKind = "expense",
  accounts,
  categories,
  onSaved,
}: TransactionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && (
          <TransactionFormBody
            key={
              editingItem
                ? `${editingItem.kind}-${editingItem.id}`
                : `new-${defaultKind}`
            }
            editingItem={editingItem}
            defaultKind={defaultKind}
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
