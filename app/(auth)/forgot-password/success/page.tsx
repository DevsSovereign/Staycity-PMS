import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { AuthHelpFooter } from "@/components/auth/auth-help-footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Password updated",
};

export default function PasswordUpdatedPage() {
  return (
    <>
      <div className="flex flex-col items-center text-center">
        <CircleCheck
          className="size-20 text-brand-500"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <h1 className="mt-5 text-heading text-ink">Password updated</h1>
        <p className="mt-2 max-w-[420px] text-body text-ink-muted">
          Your password has been changed. Sign in with your email and new
          password.
        </p>
      </div>

      <Link
        href="/login"
        className={buttonClasses({ className: "mt-8 w-full" })}
      >
        Back to sign in
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>

      <AuthHelpFooter className="mt-16" />
    </>
  );
}
