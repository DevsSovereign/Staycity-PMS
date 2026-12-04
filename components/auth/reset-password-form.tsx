"use client";

import { useId, useState, type FormEvent } from "react";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { useSimulatedSubmit } from "@/lib/hooks/use-simulated-submit";
import { PasswordInput } from "./password-input";

export function ResetPasswordForm() {
  const uid = useId();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const { pending, submitTo } = useSimulatedSubmit();

  useResetOnHide(() => {
    setPassword("");
    setConfirmPassword("");
    setMismatch(false);
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setMismatch(true);
      return;
    }
    submitTo("/forgot-password/success");
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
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
            autoFocus
            required
          />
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
        pending={pending}
        disabled={!password || !confirmPassword}
        className="mt-8"
      >
        Save new password
      </SubmitButton>
    </form>
  );
}
