"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { authApi } from "@/lib/api/auth";
import { fieldError } from "@/lib/api/errors";
import { clearRecovery, readRecovery } from "@/lib/auth/recovery";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { PasswordInput } from "./password-input";

export function ResetPasswordForm() {
  const uid = useId();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mismatch, setMismatch] = useState(false);

  const reset = useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) =>
      authApi.resetPassword(email, code, password),
    onSuccess: () => {
      clearRecovery();
      router.replace("/forgot-password/success");
    },
  });

  const passwordError = fieldError(reset.error, "newPassword");

  useResetOnHide(() => {
    setPassword("");
    setConfirmPassword("");
    setMismatch(false);
    reset.reset();
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setMismatch(true);
      return;
    }
    const recovery = readRecovery();
    if (!recovery?.code) {
      router.replace("/forgot-password");
      return;
    }
    reset.mutate({ email: recovery.email, code: recovery.code });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <FormAlert error={reset.error} className="mb-6" />

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-password`}>New password</Label>
          <PasswordInput
            id={`${uid}-password`}
            name="password"
            autoComplete="new-password"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={`${uid}-password-error`}
            autoFocus
            required
          />
          <FieldError id={`${uid}-password-error`} message={passwordError} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-confirm`}>Confirm new password</Label>
          <PasswordInput
            id={`${uid}-confirm`}
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setMismatch(false);
            }}
            required
            aria-invalid={mismatch}
            aria-describedby={mismatch ? `${uid}-error` : `${uid}-hint`}
          />
          {mismatch ? (
            <FieldError id={`${uid}-error`} message="Passwords don't match." />
          ) : (
            <p id={`${uid}-hint`} className="text-sm text-ink-subtle">
              Use a strong password.
            </p>
          )}
        </div>
      </div>

      <SubmitButton
        pending={reset.isPending}
        disabled={!password || !confirmPassword}
        className="mt-8"
      >
        Save new password
      </SubmitButton>
    </form>
  );
}
