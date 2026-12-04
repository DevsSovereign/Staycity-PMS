import { X } from "lucide-react";

export const mobileRootClasses = "max-sm:static";

export const mobilePanelClasses = "max-sm:inset-x-0 max-sm:w-auto";

export const panelLinkClasses =
  "rounded text-[13px] font-semibold text-brand-500 transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export const panelLabelClasses =
  "mb-1.5 block text-[13px] font-semibold text-ink";

export const panelFieldClasses =
  "flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink";

type PanelHeaderProps = {
  title: string;
  onClose: () => void;
};

export function PanelHeader({ title, onClose }: PanelHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="-mr-1 flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

type PanelFooterProps = {
  secondaryLabel: string;
  onSecondary: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
};

export function PanelFooter({
  secondaryLabel,
  onSecondary,
  primaryLabel,
  onPrimary,
  primaryDisabled,
}: PanelFooterProps) {
  return (
    <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
      <button type="button" onClick={onSecondary} className={panelLinkClasses}>
        {secondaryLabel}
      </button>
      <button
        type="button"
        onClick={onPrimary}
        disabled={primaryDisabled}
        className="h-9 rounded-lg bg-brand-500 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:pointer-events-none disabled:bg-brand-500/40"
      >
        {primaryLabel}
      </button>
    </div>
  );
}
