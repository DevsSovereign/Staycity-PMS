import { CircleAlert, RotateCw } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

type LoadErrorProps = {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

export function LoadError({
  error,
  onRetry,
  retrying,
  className,
}: LoadErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-danger/10 text-danger">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      {errorMessage(error) ? (
        <p className="max-w-md text-body text-ink">{errorMessage(error)}</p>
      ) : null}
      {onRetry ? (
        <Button size="sm" onClick={onRetry} disabled={retrying}>
          <RotateCw
            className={cn("size-4", retrying && "animate-spin")}
            aria-hidden="true"
          />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
