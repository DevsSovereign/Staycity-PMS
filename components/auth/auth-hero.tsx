import Image from "next/image";
import authImage from "@/assets/auth-image.jpg";
import { Logo } from "@/components/brand/logo";

export function AuthHero() {
  return (
    <aside className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-1/2 lg:shrink-0">
      <Image
        src={authImage}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes="50vw"
        className="object-cover"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-brand-500/15 via-brand-500/35 to-brand-500/75"
      />

      <div className="relative flex h-full flex-col justify-between p-12 pb-[clamp(3rem,18vh,11rem)]">
        <Logo className="h-[38px] self-start" />

        <div className="text-white">
          <p className="text-sm tracking-[0.04em] uppercase">
            Property Management System
          </p>
          <p className="mt-3 text-display">
            Welcome to
            <br />
            StayCity
          </p>
          <p className="mt-4 max-w-[320px] text-lg/7 text-white/90">
            Manage daily property operations with StayCity.
          </p>
        </div>
      </div>
    </aside>
  );
}
