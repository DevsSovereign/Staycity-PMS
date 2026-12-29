import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";

export const chatPrimary = cn(
  "flex h-10 w-full items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40",
  focusRing,
);

export const chatSecondary = cn(
  "flex h-10 w-full items-center justify-center rounded-lg border border-line bg-surface px-5 text-[13px] font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-40",
  focusRing,
);

export const chatLink = cn(
  "rounded text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline disabled:opacity-60",
  focusRing,
);
