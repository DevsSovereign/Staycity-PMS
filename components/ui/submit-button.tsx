import type { ReactNode } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

type SubmitButtonProps = {
  children: ReactNode;
  pending: boolean;
  disabled?: boolean;
  className?: string;
  type?: "submit" | "button";
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
};

export function SubmitButton({
  children,
  pending,
  disabled,
  className,
  type = "submit",
  size,
  onClick,
}: SubmitButtonProps) {
  return (
    <Button
      type={type}
      size={size}
      onClick={onClick}
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn("w-full", className)}
    >
      {pending ? (
        <LoaderCircle className="size-5 animate-spin" aria-label="Loading" />
      ) : (
        <>
          {children}
          <ArrowRight className="size-4" aria-hidden="true" />
        </>
      )}
    </Button>
  );
}
