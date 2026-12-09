import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeftRight, ArrowRight, Pencil, Trash2 } from "lucide-react";
import { MasterIcon } from "@/components/common/MasterIcon";
import { formatCurrency } from "@/lib/format";
import type { UnifiedTransaction } from "@/lib/transaction-helpers";
import { cn } from "@/lib/utils";
import type { Account, Category } from "@/types/api";

const ACTION_WIDTH = 112; // 2 tombol × 56px (w-14)
const OPEN_THRESHOLD = 36;
const DRAG_ACTIVATION_PX = 8;

interface SwipeableTransactionRowProps {
  tx: UnifiedTransaction;
  category?: Category;
  account?: Account;
  fromAcc?: Account;
  toAcc?: Account;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (tx: UnifiedTransaction) => void;
  onDelete: (tx: UnifiedTransaction) => void;
}

export function SwipeableTransactionRow({
  tx,
  category,
  account,
  fromAcc,
  toAcc,
  isOpen,
  onOpenChange,
  onEdit,
  onDelete,
}: SwipeableTransactionRowProps) {
  const [dragOffset, setDragOffset] = useState<number | null>(null);

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    baseOffset: number;
    mode: "idle" | "horizontal" | "vertical";
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    baseOffset: 0,
    mode: "idle",
  });

  const currentOffset =
    dragOffset !== null ? dragOffset : isOpen ? -ACTION_WIDTH : 0;

  const resetGesture = () => {
    gestureRef.current.active = false;
    gestureRef.current.pointerId = null;
    gestureRef.current.mode = "idle";
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset: isOpen ? -ACTION_WIDTH : 0,
      mode: "idle",
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.mode === "idle") {
      if (Math.abs(dy) > DRAG_ACTIVATION_PX && Math.abs(dy) > Math.abs(dx)) {
        g.mode = "vertical";
        g.active = false;
        setDragOffset(null);
        return;
      }

      if (Math.abs(dx) > DRAG_ACTIVATION_PX && Math.abs(dx) > Math.abs(dy)) {
        g.mode = "horizontal";
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan jika browser menolak pointer capture
        }
      } else {
        return;
      }
    }

    if (g.mode === "horizontal") {
      const clamped = Math.max(-ACTION_WIDTH, Math.min(0, g.baseOffset + dx));
      setDragOffset(clamped);
    }
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    const wasHorizontal = g.mode === "horizontal";
    const dx = e.clientX - g.startX;
    const finalOffset = Math.max(-ACTION_WIDTH, Math.min(0, g.baseOffset + dx));

    if (wasHorizontal) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Abaikan
      }

      if (isOpen) {
        onOpenChange(finalOffset <= -(ACTION_WIDTH - OPEN_THRESHOLD));
      } else {
        onOpenChange(finalOffset <= -OPEN_THRESHOLD);
      }
    } else if (isOpen) {
      // Tap pada baris yang sedang terbuka untuk menutupnya kembali
      onOpenChange(false);
    }

    setDragOffset(null);
    resetGesture();
  };

  const handlePointerCancel = () => {
    setDragOffset(null);
    resetGesture();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onOpenChange(true);
    } else if (e.key === "ArrowRight" || e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        onOpenChange(false);
      }
    }
  };

  const categoryTitle =
    tx.kind === "transfer"
      ? "Transfer Antar Rekening"
      : (category?.name ?? "Kategori Dihapus");
  const primaryTitle = tx.note || categoryTitle;

  return (
    <div className="relative overflow-hidden">
      {/* Lapisan Belakang: Tombol Aksi Edit & Hapus */}
      <div
        aria-hidden={!isOpen && dragOffset === null}
        className="absolute inset-y-0 right-0 flex w-28 items-stretch"
      >
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => {
            onOpenChange(false);
            onEdit(tx);
          }}
          aria-label={`Edit transaksi ${tx.id}`}
          className="flex w-14 flex-col items-center justify-center gap-0.5 bg-[#0066AE] text-white transition-colors hover:bg-blue-700 active:bg-blue-800"
        >
          <Pencil className="h-4 w-4" />
          <span className="text-[10px] font-medium">Edit</span>
        </button>

        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => {
            onOpenChange(false);
            onDelete(tx);
          }}
          aria-label={`Hapus transaksi ${tx.id}`}
          className="flex w-14 flex-col items-center justify-center gap-0.5 bg-destructive text-white transition-colors hover:bg-destructive/90 active:bg-destructive/80"
        >
          <Trash2 className="h-4 w-4" />
          <span className="text-[10px] font-medium">Hapus</span>
        </button>
      </div>

      {/* Lapisan Depan: Konten Baris Transaksi */}
      <div
        role="group"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerCancel}
        style={{ transform: `translate3d(${currentOffset}px, 0, 0)` }}
        className={cn(
          "relative z-10 flex items-center justify-between gap-3 bg-card py-3 touch-pan-y select-none focus:outline-none",
          dragOffset === null
            ? "transition-transform duration-200 ease-out"
            : "transition-none",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {tx.kind === "transfer" ? (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          ) : (
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
              style={{
                backgroundColor: category?.color || "#4b5563",
              }}
            >
              <MasterIcon iconName={category?.icon} />
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {primaryTitle}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {tx.kind === "transfer" ? (
                <span className="inline-flex items-center gap-1 truncate">
                  <span>{fromAcc?.name ?? tx.from_account_id}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" />
                  <span>{toAcc?.name ?? tx.to_account_id}</span>
                </span>
              ) : (
                <>
                  {tx.note && (
                    <>
                      <span className="truncate">{categoryTitle}</span>
                      <span>•</span>
                    </>
                  )}
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: account?.color || "#64748b",
                      }}
                    />
                    <span className="truncate">
                      {account?.name ?? tx.account_id}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <span
          className={cn(
            "shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums",
            tx.kind === "income" && "text-emerald-600 dark:text-emerald-400",
            tx.kind === "expense" && "text-rose-600 dark:text-rose-400",
          )}
        >
          {tx.kind === "income" && "+"}
          {tx.kind === "expense" && "-"}
          {formatCurrency(tx.amount)}
        </span>
      </div>
    </div>
  );
}
