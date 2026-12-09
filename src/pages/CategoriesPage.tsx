import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tags,
  Trash2,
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
import { MasterIcon } from "@/components/common/MasterIcon";
import { CATEGORY_ICON_OPTIONS, PRESET_COLORS } from "@/lib/master-presets";
import { cn } from "@/lib/utils";
import { categoryService } from "@/services/category.service";
import type { Category, CategoryType } from "@/types/api";

type TypeFilter = "all" | CategoryType;

interface CategoryFormState {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  is_active: boolean;
}

const DEFAULT_FORM: CategoryFormState = {
  name: "",
  type: "expense",
  icon: "utensils",
  color: PRESET_COLORS[4],
  is_active: true,
};

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(
    () => categoryService.getCached() ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => !categoryService.getCached(),
  );
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  // State Dialog Form
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryFormState>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);

  // State Dialog Hapus
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const TYPE_FILTER_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
    { value: "all", label: "Semua Tipe" },
    { value: "expense", label: "Pengeluaran (Expense)" },
    { value: "income", label: "Pemasukan (Income)" },
  ];

  useEffect(() => {
    let cancelled = false;

    categoryService
      .getAll()
      .then((list) => {
        if (cancelled) return;
        setCategories(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : "Gagal memuat daftar kategori.";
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

  const openCreateModal = (defaultType: CategoryType = "expense") => {
    setEditingCategory(null);
    setForm({
      ...DEFAULT_FORM,
      type: defaultType,
      icon: defaultType === "income" ? "briefcase" : "utensils",
      color: defaultType === "income" ? PRESET_COLORS[2] : PRESET_COLORS[4],
    });
    setFormOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      type: category.type,
      icon: category.icon || "tag",
      color: category.color || PRESET_COLORS[0],
      is_active: category.is_active ?? true,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("Nama kategori wajib diisi.");
      return;
    }

    setSubmitting(true);

    try {
      if (editingCategory) {
        await categoryService.update({
          id: editingCategory.id,
          name: trimmedName,
          type: form.type,
          icon: form.icon,
          color: form.color,
          is_active: form.is_active,
        });
        toast.success("Kategori berhasil diperbarui.");
      } else {
        await categoryService.create({
          name: trimmedName,
          type: form.type,
          icon: form.icon,
          color: form.color,
        });
        toast.success("Kategori baru berhasil ditambahkan.");
      }

      setFormOpen(false);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menyimpan kategori.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await categoryService.remove(deleteTarget.id);
      toast.success(`Kategori "${deleteTarget.name}" berhasil dihapus.`);
      setDeleteTarget(null);
      handleRefresh();
    } catch (err: unknown) {
      const message =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Gagal menghapus kategori.";
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const { filteredCategories, expenseCount, incomeCount } = useMemo(() => {
    const q = search.trim().toLowerCase();
    let exp = 0;
    let inc = 0;

    categories.forEach((cat) => {
      if (cat.type === "expense") exp += 1;
      if (cat.type === "income") inc += 1;
    });

    const filtered = categories.filter((cat) => {
      if (typeFilter !== "all" && cat.type !== typeFilter) return false;
      if (q && !cat.name.toLowerCase().includes(q)) return false;
      return true;
    });

    return {
      filteredCategories: filtered,
      expenseCount: exp,
      incomeCount: inc,
    };
  }, [categories, search, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kategori</h1>
          <p className="text-sm text-muted-foreground">
            Atur kategori pemasukan dan pengeluaran (kategori pengeluaran
            dipakai juga oleh Budget)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Muat ulang kategori"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          <Button
            onClick={() =>
              openCreateModal(typeFilter === "income" ? "income" : "expense")
            }
          >
            <Plus className="mr-2 h-4 w-4" />
            Tambah Kategori
          </Button>
        </div>
      </div>

      {/* Kartu Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Kategori
            </CardTitle>
            <div className="rounded-md bg-muted p-2 text-foreground">
              <Tags className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Kategori Pengeluaran
            </CardTitle>
            <div className="rounded-md bg-rose-500/10 p-2 text-rose-600">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              {expenseCount}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Kategori Pemasukan
            </CardTitle>
            <div className="rounded-md bg-emerald-500/10 p-2 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {incomeCount}
            </div>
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
            <CardTitle className="text-base">Daftar Kategori</CardTitle>
            <CardDescription>
              Kelompokkan transaksi agar laporan & budget lebih akurat
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kategori..."
                className="pl-8 sm:w-52"
              />
            </div>
            <Select
              value={typeFilter}
              onValueChange={(val) => {
                if (val) setTypeFilter(val as TypeFilter);
              }}
            >
              <SelectTrigger className="w-fit max-w-full">
                <SelectValue placeholder="Tipe">
                  <span className="inline-grid text-left">
                    <span className="col-start-1 row-start-1 truncate">
                      {TYPE_FILTER_OPTIONS.find(
                        (opt) => opt.value === typeFilter,
                      )?.label ?? "Tipe"}
                    </span>
                    {TYPE_FILTER_OPTIONS.map((opt) => (
                      <span
                        key={opt.value}
                        aria-hidden="true"
                        className="col-start-1 row-start-1 invisible h-0 overflow-hidden whitespace-nowrap pointer-events-none select-none"
                      >
                        {opt.label}
                      </span>
                    ))}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="min-w-(--anchor-width) w-max">
                {TYPE_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading && categories.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-lg bg-muted/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              {categories.length === 0
                ? "Belum ada kategori. Klik 'Tambah Kategori' untuk memulai."
                : "Tidak ada kategori yang cocok dengan filter pencarian."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((cat) => (
                  <TableRow
                    key={cat.id}
                    className={cn(!cat.is_active && "opacity-60")}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: cat.color || "#4b5563" }}
                        >
                          <MasterIcon iconName={cat.icon} />
                        </div>
                        <div>
                          <p className="font-medium">{cat.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {cat.id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          cat.type === "income"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-400",
                        )}
                      >
                        {cat.type === "income" ? "Pemasukan" : "Pengeluaran"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={cat.is_active ? "default" : "outline"}
                        className={cn(
                          cat.is_active &&
                            "bg-emerald-600 hover:bg-emerald-600/90 text-white",
                        )}
                      >
                        {cat.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(cat)}
                          aria-label={`Edit ${cat.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Hapus ${cat.name}`}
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

      {/* Dialog Tambah / Edit Kategori */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? "Edit Kategori" : "Tambah Kategori"}
              </DialogTitle>
              <DialogDescription>
                Tentukan nama, tipe transaksi, ikon, dan warna kategori.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cat-name">Nama Kategori</Label>
                <Input
                  id="cat-name"
                  placeholder="Contoh: Makan & Minum, Gaji Bulanan"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Tipe Kategori</Label>
                  <Select
                    value={form.type}
                    onValueChange={(val) => {
                      if (val) {
                        setForm((prev) => ({
                          ...prev,
                          type: val as CategoryType,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Pilih tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">
                        Pengeluaran (Expense)
                      </SelectItem>
                      <SelectItem value="income">Pemasukan (Income)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {editingCategory && (
                  <div className="space-y-2">
                    <Label>Status Kategori</Label>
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
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {CATEGORY_ICON_OPTIONS.map((opt) => {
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
                  : editingCategory
                    ? "Simpan Perubahan"
                    : "Tambah Kategori"}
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
            <DialogTitle>Hapus Kategori?</DialogTitle>
            <DialogDescription>
              Kategori{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              akan dihapus dari daftar aktif.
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
