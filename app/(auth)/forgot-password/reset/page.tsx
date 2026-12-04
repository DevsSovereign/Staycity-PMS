import type { Metadata } from "next";
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthHelpFooter } from "@/components/auth/auth-help-footer";
import { BackToSignIn } from "@/components/auth/back-to-sign-in";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Create a new password",
};

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeader
        title="Create a new password"
        description="Enter and confirm your new password to regain access to StayCity PMS."
      />

      <div className="mt-9">
        <ResetPasswordForm />
      </div>

      <BackToSignIn className="mt-7" />

      <AuthHelpFooter className="mt-9" />
    </>
  );
}
