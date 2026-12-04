"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";

type PasswordInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "trailing"
>;

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? Eye : EyeOff;

  useResetOnHide(() => setVisible(false));

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="flex size-8 items-center justify-center rounded-md text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <ToggleIcon className="size-[18px]" strokeWidth={1.75} />
        </button>
      }
    />
  );
}
