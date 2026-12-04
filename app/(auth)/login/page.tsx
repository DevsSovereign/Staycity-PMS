import type { Metadata } from "next";
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthHelpFooter } from "@/components/auth/auth-help-footer";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <>
      <AuthHeader
        title="Sign in to your StayCity PMS account"
        description="Enter your email and password to access your assigned properties."
      />

      <div className="mt-9">
        <LoginForm />
      </div>

      <AuthHelpFooter className="mt-7">
        Need help? Contact your Host or the StayCity support team
      </AuthHelpFooter>
    </>
  );
}
