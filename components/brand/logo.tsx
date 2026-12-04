import Image from "next/image";
import logo from "@/assets/brand/staycity-logo.png";
import { cn } from "@/lib/utils/cn";

export function Logo({ className = "h-[38px]" }: { className?: string }) {
  return (
    <Image
      src={logo}
      alt="StayCity"
      loading="eager"
      className={cn("w-auto", className)}
    />
  );
}
