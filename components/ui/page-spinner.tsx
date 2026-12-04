import { LoaderCircle } from "lucide-react";

export function PageSpinner() {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <LoaderCircle
        className="size-6 animate-spin text-brand-500"
        aria-label="Loading"
      />
    </div>
  );
}
