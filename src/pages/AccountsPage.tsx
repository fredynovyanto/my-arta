import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiClientError } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { MasterIcon } from "@/components/common/MasterIcon";
import {
  ACCOUNT_ICON_OPTIONS,
  ACCOUNT_TYPE_LABEL,
  ACCOUNT_TYPE_OPTIONS,
  PRESET_COLORS,
} from "@/lib/master-presets";
import { cn } from "@/lib/utils";
import { accountService } from "@/services/account.service";
import type { Account, AccountType } from "@/types/api";
import { CurrencyInput } from "@/components/common/CurrencyInput";

type StatusFilter = "all" | "active" | "inactive";

interface AccountFormState {
  name: string;
  type: AccountType;
  opening_balance: string;
  icon: string;
  color: string;
  is_active: boolean;
}

const DEFAULT_FORM: AccountFormState = {
  name: "",
  type: "bank",
  opening_balance: "0",
  icon: "landmark",
  color: PRESET_COLORS[1],
  is_active: true,
};

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>(
    () => accountService.getCached() ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => !accountService.getCached(),
  );
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // State Dialog Form
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [form, setForm] = useState<AccountFormState>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);

  // State Dialog Hapus
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    accountService
      .getAll()
      .then((list) => {
        if (cancelled) return;
        setAccounts(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : "Gagal memuat daftar rekening.";
        setError(message);
        if (reloadTick > 0) toast.error(message);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const openCreateModal = () => {
    setEditingAccount(null);
    setForm(DEFAULT_FORM);
    setFormOpen(true);
  };

  const openEditModal = (account: Account) => {
    setEditingAccount(account);
    setForm({
      name: account.name,
      type: account.type,
      opening_balance: String(account.opening_balance ?? 0),
      icon: account.icon || "wallet",
      color: account.color || PRESET_COLORS[1],
      is_active: account.is_active ?? true,
    });
    setFormOpen(true);
  };

  const handleTypeChange = (nextType: AccountType) => {
    const preset = ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value === nextType);
    setForm((prev) => ({
      ...prev,
      type: nextType,
      icon: editingAccount ? prev.icon : (preset?.defaultIcon ?? prev.icon),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("Nama rekening wajib diisi.");
      return;
    }

    const openingBalance = Number(form.opening_balance || 0);
    if (
      !editingAccount &&
      (Number.isNaN(openingBalance) || openingBalance < 0)
    ) {
      toast.error("Saldo awal tidak valid.");
      return;
    }

    setSubmitting(true);

    try {
      if (editingAccount) {
        await accountService.update({
          id: editingAccount.id,
          name: trimmedName,
          type: form.type,
          icon: form.icon,
          color: form.color,
          is_active: form.is_active,
        });
        toast.success("Rekening berhasil diperbarui.");
      } else {
        await accountService.create({
          name: trimmedName,
          type: form.type,
          opening_balance: openingBalance,
          icon: form.icon,
          color: form.color,
        });
        toast.success("Rekening baru berhasil ditambahkan.");
      }

      setFormOpen(false);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menyimpan rekening.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await accountService.remove(deleteTarget.id);
      toast.success(`Rekening "${deleteTarget.name}" berhasil dihapus.`);
      setDeleteTarget(null);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menghapus rekening.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const { filteredAccounts, totalActiveBalance, activeCount } = useMemo(() => {
    const q = search.trim().toLowerCase();
    let activeTotal = 0;
    let activeCounter = 0;

    accounts.forEach((acc) => {
      if (acc.is_active) {
        activeTotal += Number(acc.current_balance || 0);
        activeCounter += 1;
      }
    });

    const filtered = accounts.filter((acc) => {
      if (statusFilter === "active" && !acc.is_active) return false;
      if (statusFilter === "inactive" && acc.is_active) return false;
      if (q && !acc.name.toLowerCase().includes(q)) return false;
      return true;
    });

    return {
      filteredAccounts: filtered,
      totalActiveBalance: activeTotal,
      activeCount: activeCounter,
    };
  }, [accounts, search, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rekening</h1>
          <p className="text-sm text-muted-foreground">
            Kelola sumber dana tunai, bank, e-wallet, dan investasi Anda
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Muat ulang rekening"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          <Button onClick={openCreateModal}>
            <Plus className="mr-2 h-4 w-4" />
            Tambah Rekening
          </Button>
        </div>
      </div>

      {/* Ringkasan Rekening */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Saldo Rekening Aktif
            </CardTitle>
            <div className="rounded-md bg-blue-500/10 p-2 text-blue-600">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(totalActiveBalance)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Dari {activeCount} rekening aktif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Rekening Terdaftar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {accounts.length}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {accounts.length - activeCount} rekening nonaktif
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Error Banner */}
      {error && !loading && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Filter & Tabel */}
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Daftar Rekening</CardTitle>
            <CardDescription>
              Saldo saat ini otomatis diperbarui setiap ada pemasukan,
              pengeluaran, atau transfer
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari rekening..."
                className="pl-8 sm:w-52"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                if (val) setStatusFilter(val as StatusFilter);
              }}
            >
              {/* <SelectTrigger className="sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger> */}
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="Filter Status">
                  {statusFilter === "all"
                    ? "Semua Status"
                    : statusFilter === "active"
                      ? "Aktif"
                      : "Nonaktif"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading && accounts.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-lg bg-muted/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              {accounts.length === 0
                ? "Belum ada rekening. Klik 'Tambah Rekening' untuk memulai."
                : "Tidak ada rekening yang cocok dengan filter pencarian."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rekening</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="text-right">Saldo Awal</TableHead>
                  <TableHead className="text-right">Saldo Saat Ini</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAccounts.map((acc) => (
                  <TableRow
                    key={acc.id}
                    className={cn(!acc.is_active && "opacity-60")}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: acc.color || "#0f172a" }}
                        >
                          <MasterIcon
                            iconName={acc.icon}
                            fallbackType={acc.type}
                          />
                        </div>
                        <div>
                          <p className="font-medium">{acc.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {acc.id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {ACCOUNT_TYPE_LABEL[acc.type] ?? acc.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatCurrency(acc.opening_balance)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(acc.current_balance)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={acc.is_active ? "default" : "outline"}
                        className={cn(
                          acc.is_active &&
                            "bg-emerald-600 hover:bg-emerald-600/90 text-white",
                        )}
                      >
                        {acc.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(acc)}
                          aria-label={`Edit ${acc.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(acc)}
                          aria-label={`Hapus ${acc.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit Rekening */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editingAccount ? "Edit Rekening" : "Tambah Rekening"}
              </DialogTitle>
              <DialogDescription>
                {editingAccount
                  ? "Perbarui informasi rekening. Perubahan saldo dilakukan lewat menu Transaksi."
                  : "Buat rekening baru beserta saldo awal saat ini."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="acc-name">Nama Rekening</Label>
                <Input
                  id="acc-name"
                  placeholder="Contoh: BCA Utama, GoPay, Dompet Tunai"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Tipe Rekening</Label>
                  <Select
                    value={form.type}
                    onValueChange={(val) => {
                      if (val) handleTypeChange(val as AccountType);
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Pilih tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {!editingAccount ? (
                  <div className="space-y-2">
                    <Label htmlFor="acc-opening">Saldo Awal (Rp)</Label>
                    <CurrencyInput
                      id="acc-opening"
                      placeholder="0"
                      value={form.opening_balance}
                      onValueChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          opening_balance: val,
                        }))
                      }
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>Status Rekening</Label>
                    <Select
                      value={form.is_active ? "active" : "inactive"}
                      onValueChange={(val) => {
                        if (val) {
                          setForm((prev) => ({
                            ...prev,
                            is_active: val === "active",
                          }));
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Aktif</SelectItem>
                        <SelectItem value="inactive">Nonaktif</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Pilihan Ikon */}
              <div className="space-y-2">
                <Label>Ikon</Label>
                <div className="flex flex-wrap gap-2">
                  {ACCOUNT_ICON_OPTIONS.map((opt) => {
                    const selected = form.icon === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, icon: opt.value }))
                        }
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                          selected
                            ? "border-primary bg-primary/10 text-primary"
                            : "hover:bg-muted text-muted-foreground",
                        )}
                      >
                        <MasterIcon
                          iconName={opt.value}
                          fallbackType={form.type}
                          className="h-3.5 w-3.5"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pilihan Warna */}
              <div className="space-y-2">
                <Label>Warna</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, color: hex }))
                      }
                      className={cn(
                        "h-7 w-7 rounded-full border-2 transition-transform",
                        form.color === hex
                          ? "scale-110 border-foreground"
                          : "border-transparent",
                      )}
                      style={{ backgroundColor: hex }}
                      aria-label={`Pilih warna ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, color: e.target.value }))
                    }
                    className="h-7 w-9 cursor-pointer rounded border bg-transparent p-0.5"
                    aria-label="Warna kustom"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={submitting}
              >
                Batal
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? "Menyimpan..."
                  : editingAccount
                    ? "Simpan Perubahan"
                    : "Tambah Rekening"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus Rekening?</DialogTitle>
            <DialogDescription>
              Rekening{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              akan dihapus dari daftar aktif. Riwayat transaksi lama tetap
              tersimpan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
