import type { Metadata } from "next";
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthHelpFooter } from "@/components/auth/auth-help-footer";
import { BackToSignIn } from "@/components/auth/back-to-sign-in";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader
        title="Forgot your password?"
        description="Enter the email address you use for StayCity PMS. We'll email you a verification code."
      />

      <div className="mt-9">
        <ForgotPasswordForm />
      </div>

      <BackToSignIn className="mt-7" />

      <AuthHelpFooter className="mt-9" />
    </>
  );
}
