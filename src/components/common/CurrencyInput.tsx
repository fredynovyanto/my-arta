import { useRef, type ChangeEvent, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatThousand, sanitizeNumericString } from "@/lib/format";

interface CurrencyInputProps extends Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "onChange" | "inputMode" | "ref"
> {
  value: string | number;
  onValueChange: (rawValue: string) => void;
}

export function CurrencyInput({
  value,
  onValueChange,
  ...props
}: CurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const displayValue = formatThousand(value);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const rawInput = e.target.value;
    const selectionStart = e.target.selectionStart ?? rawInput.length;

    const rawDigits = rawInput.replace(/\D/g, "");
    const sanitized = sanitizeNumericString(rawInput);
    const formatted = formatThousand(sanitized);

    // Hitung jumlah digit sebelum kursor agar posisi kursor tidak melompat ke akhir
    const digitsBeforeCursor = rawInput
      .slice(0, selectionStart)
      .replace(/\D/g, "").length;
    const leadingZerosRemoved = rawDigits.length - sanitized.length;
    const targetDigitsBeforeCursor = Math.max(
      0,
      digitsBeforeCursor - Math.max(0, leadingZerosRemoved),
    );

    let nextCursor = 0;
    let countedDigits = 0;
    while (
      nextCursor < formatted.length &&
      countedDigits < targetDigitsBeforeCursor
    ) {
      if (/\d/.test(formatted[nextCursor])) {
        countedDigits += 1;
      }
      nextCursor += 1;
    }

    onValueChange(sanitized);

    requestAnimationFrame(() => {
      const inputEl = inputRef.current;
      if (inputEl && document.activeElement === inputEl) {
        inputEl.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  return (
    <Input
      {...props}
      ref={inputRef}
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
    />
  );
}
