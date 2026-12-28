"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { authApi } from "@/lib/api/auth";
import { readRecovery, saveRecovery } from "@/lib/auth/recovery";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";

const CODE_LENGTH = 6;
const emptyCode = () => Array<string>(CODE_LENGTH).fill("");

export function VerifyCodeForm() {
  const uid = useId();
  const router = useRouter();
  const [code, setCode] = useState(emptyCode);

  const verify = useMutation({
    mutationFn: ({ email, value }: { email: string; value: string }) =>
      authApi.verifyCode(email, value),
    onSuccess: (_, { email, value }) => {
      saveRecovery({ email, code: value });
      router.push("/forgot-password/reset");
    },
  });

  const resend = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => setCode(emptyCode()),
  });

  useResetOnHide(() => {
    setCode(emptyCode());
    verify.reset();
    resend.reset();
  });

  const email = () => readRecovery()?.email;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const address = email();
    if (!address) {
      router.replace("/forgot-password");
      return;
    }
    verify.mutate({ email: address, value: code.join("") });
  };

  const handleResend = () => {
    const address = email();
    if (!address) {
      router.replace("/forgot-password");
      return;
    }
    verify.reset();
    resend.mutate(address);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <FormAlert error={verify.error ?? resend.error} className="mb-6" />

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-code`}>Verification code</Label>
        <OtpInput
          id={`${uid}-code`}
          name="code"
          value={code}
          onChange={setCode}
          disabled={verify.isPending}
          autoFocus
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-1.5 text-body text-ink-muted">
        <span>Didn&apos;t receive a code?</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={resend.isPending}
          className="rounded font-medium text-brand-500 underline underline-offset-2 transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:opacity-60"
        >
          Resend code
        </button>
      </div>

      <SubmitButton
        pending={verify.isPending}
        disabled={!code.every(Boolean)}
        className="mt-6"
      >
        Verify code
      </SubmitButton>
    </form>
  );
}
