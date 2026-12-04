import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthHelpFooter } from "@/components/auth/auth-help-footer";
import { BackToSignIn } from "@/components/auth/back-to-sign-in";
import { SentToEmail } from "@/components/auth/sent-to-email";
import { VerifyCodeForm } from "@/components/auth/verify-code-form";

export const metadata: Metadata = {
  title: "Verify your email",
};

export default function VerifyEmailPage() {
  return (
    <>
      <h1 className="text-heading text-ink">Verify your email</h1>
      <div className="mt-1 text-body text-ink-muted">
        <Suspense
          fallback={<p>Enter the verification code sent to your email.</p>}
        >
          <SentToEmail />
        </Suspense>
        <Link
          href="/forgot-password"
          className="rounded font-medium text-brand-500 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          Change email address
        </Link>
      </div>

      <div className="mt-9">
        <VerifyCodeForm />
      </div>

      <BackToSignIn className="mt-7" />

      <AuthHelpFooter className="mt-9" />
    </>
  );
}
