import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function BackToSignIn({ className }: { className?: string }) {
  return (
    <Link
      href="/login"
      className={cn(
        "inline-flex items-center gap-1.5 self-start rounded text-body text-brand-500 transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
        className,
      )}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to sign in
    </Link>
  );
}
