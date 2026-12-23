"use client";

import { useState } from "react";
import { OptionSelect } from "@/components/ui/option-select";
import { useOptionGroup } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";

const numberClasses =
  "w-full min-w-0 [appearance:textfield] bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder disabled:text-ink [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

function splitPhone(value: string, codes: string[]) {
  const compact = value.replace(/[\s()-]/g, "");
  const code = codes
    .filter((item) => item && compact.startsWith(item))
    .sort((a, b) => b.length - a.length)[0];
  if (code) return { code, number: compact.slice(code.length) };
  if (compact.startsWith("+")) return { code: "+", number: compact.slice(1) };
  return { code: "", number: compact };
}

export function PhoneNumberInput({
  id,
  value,
  onChange,
  disabled,
  className,
  "aria-describedby": describedBy,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-describedby"?: string;
}) {
  const { options } = useOptionGroup("common.phoneCountryCodes");
  const [pendingCode, setPendingCode] = useState("");
  const parts = splitPhone(value, [
    ...options.map((option) => option.value),
    pendingCode,
  ]);
  const code = parts.code || (parts.number ? "" : pendingCode);

  const emit = (nextCode: string, nextNumber: string) => {
    const number = nextNumber.trim();
    setPendingCode(nextCode);
    onChange(number ? `${nextCode.trim()}${number}` : "");
  };

  return (
    <div
      className={cn(
        "flex h-10 overflow-hidden rounded-lg border border-line bg-surface transition-colors focus-within:border-brand-500 hover:border-line-strong",
        disabled && "bg-[#f2f4f7] hover:border-line",
        className,
      )}
    >
      <OptionSelect
        group="common.phoneCountryCodes"
        aria-describedby={describedBy}
        value={code}
        onChange={(next) => emit(next, parts.number)}
        disabled={disabled}
        placeholder="Code"
        className="w-28 shrink-0 border-r border-line bg-transparent px-2 text-[13px] font-semibold text-ink outline-none placeholder:text-ink-placeholder"
      />
      <input
        id={id}
        type="number"
        inputMode="tel"
        autoComplete="tel-national"
        aria-describedby={describedBy}
        value={parts.number}
        disabled={disabled}
        onChange={(event) => emit(code, event.target.value)}
        className={numberClasses}
      />
    </div>
  );
}
