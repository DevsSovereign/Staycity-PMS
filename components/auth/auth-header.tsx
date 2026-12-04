import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type AuthHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  className?: string;
};

export function AuthHeader({ title, description, className }: AuthHeaderProps) {
  return (
    <header className={className}>
      <h1 className="text-heading text-ink">{title}</h1>
      {description ? (
        <div className={cn("mt-1 text-body text-ink-muted")}>{description}</div>
      ) : null}
    </header>
  );
}
