"use client";

import { OptionSelect } from "@/components/ui/option-select";
import { useOptionGroup } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";
import { splitPhone } from "./format";

export type PhoneValue = { countryCode: string; phone: string };

export function usePhoneCodes() {
  const { options } = useOptionGroup("common.phoneCountryCodes");
  return options.map((option) => option.value);
}

export function PhoneField({
  id,
  value,
  onChange,
  className,
  invalid,
}: {
  id: string;
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  className?: string;
  invalid?: boolean;
}) {
  const codes = usePhoneCodes();
  const shown =
    codes.length > 0 && value.countryCode && !codes.includes(value.countryCode)
      ? splitPhone(`${value.countryCode}${value.phone}`, codes)
      : value;
  return (
    <div
      className={cn(
        "flex h-10 overflow-hidden rounded-lg border border-line bg-surface transition-colors focus-within:border-brand-500 hover:border-line-strong",
        className,
      )}
    >
      <label className="contents">
        <span className="sr-only">Country code</span>
        <OptionSelect
          group="common.phoneCountryCodes"
          value={shown.countryCode}
          onChange={(countryCode) => onChange({ ...shown, countryCode })}
          placeholder="Code"
          className="w-24 shrink-0 border-r border-line bg-transparent px-3 text-[13px] font-semibold text-ink outline-none placeholder:text-ink-placeholder"
        />
      </label>
      <input
        id={id}
        type="number"
        inputMode="tel"
        autoComplete="tel-national"
        aria-invalid={invalid || undefined}
        value={shown.phone}
        onChange={(event) => onChange({ ...shown, phone: event.target.value })}
        placeholder="Enter phone number"
        className="w-full min-w-0 [appearance:textfield] bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </div>
  );
}
