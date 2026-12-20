import { CircleAlert } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

type FormAlertProps = {
  error: unknown;
  className?: string;
};

export function FormAlert({ error, className }: FormAlertProps) {
  const message = errorMessage(error);
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm text-danger",
        className,
      )}
    >
      <CircleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
