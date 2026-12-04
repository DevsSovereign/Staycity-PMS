import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

type ButtonVariant = "primary";
type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 focus-visible:ring-brand-500/25 disabled:bg-brand-500/40",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-11 px-6",
  md: "h-12 px-6",
  lg: "h-14 px-6",
};

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

export function buttonClasses({
  variant = "primary",
  size = "lg",
  className,
}: ButtonStyleOptions = {}) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-[10px] text-body font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-none focus-visible:ring-4",
    "disabled:pointer-events-none",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> &
  Omit<ButtonStyleOptions, "className">;

export function Button({
  variant,
  size,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
}
