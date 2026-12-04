import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type AuthHelpFooterProps = {
  children?: ReactNode;
  className?: string;
};

export function AuthHelpFooter({
  children = "Need help? Contact your Host or StayCity Support",
  className,
}: AuthHelpFooterProps) {
  return (
    <footer
      className={cn(
        "flex items-center gap-2 border-t border-line pt-5 text-body text-ink-muted",
        className,
      )}
    >
      <Info className="size-[18px] shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </footer>
  );
}
