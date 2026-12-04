"use client";

import { useId, useState, type FormEvent } from "react";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { useSimulatedSubmit } from "@/lib/hooks/use-simulated-submit";

const CODE_LENGTH = 6;
const emptyCode = () => Array<string>(CODE_LENGTH).fill("");

export function VerifyCodeForm() {
  const uid = useId();
  const [code, setCode] = useState(emptyCode);
  const { pending, submitTo } = useSimulatedSubmit();

  useResetOnHide(() => setCode(emptyCode()));

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitTo("/forgot-password/reset");
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-code`}>Verification code</Label>
        <OtpInput
          id={`${uid}-code`}
          name="code"
          value={code}
          onChange={setCode}
          disabled={pending}
          autoFocus
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-1.5 text-body text-ink-muted">
        <span>Didn&apos;t receive a code?</span>
        <button
          type="button"
          onClick={() => setCode(emptyCode())}
          className="rounded font-medium text-brand-500 underline underline-offset-2 transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          Resend code
        </button>
      </div>

      <SubmitButton
        pending={pending}
        disabled={!code.every(Boolean)}
        className="mt-6"
      >
        Verify code
      </SubmitButton>
    </form>
  );
}
