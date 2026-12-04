import { AuthHero } from "@/components/auth/auth-hero";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh">
      <AuthHero />

      <main className="flex min-w-0 flex-1 items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[576px]">
          <Logo className="mb-10 h-[38px] lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
