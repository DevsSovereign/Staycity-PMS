"use client";

import type { OptionGroup } from "@/lib/api/options";
import { useOptionGroup, useOptionLabel } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";

type OptionSelectProps = {
  group: OptionGroup;
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  includeUnselectable?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function OptionSelect({
  group,
  value,
  onChange,
  placeholder = "Select an option",
  includeUnselectable = false,
  className,
  ...field
}: OptionSelectProps) {
  const { options, available, pending } = useOptionGroup(group);

  if (!available && !pending) {
    return (
      <input
        {...field}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={className}
      />
    );
  }

  const choices = options.filter(
    (option) =>
      includeUnselectable ||
      (option.selectable !== false && option.permitted !== false) ||
      option.value === value,
  );

  return (
    <select
      {...field}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={field.disabled || pending}
      className={cn("appearance-auto", className)}
    >
      <option value="">{placeholder}</option>
      {choices.map((option) => (
        <option
          key={option.value}
          value={option.value}
          disabled={option.permitted === false}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function useOptionRequiresNote(group: OptionGroup, value: string) {
  const { options } = useOptionGroup(group);
  return (
    options.find((option) => option.value === value)?.requiresNote === true
  );
}

export function OptionLabel({
  group,
  value,
}: {
  group: OptionGroup;
  value: string | null | undefined;
}) {
  const label = useOptionLabel(group);
  return <>{label(value)}</>;
}
