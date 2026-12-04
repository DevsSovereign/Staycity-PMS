"use client";

import { useId, useRef, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { useSimulatedSubmit } from "@/lib/hooks/use-simulated-submit";

export function ForgotPasswordForm() {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { pending, submitTo } = useSimulatedSubmit();

  useResetOnHide(() => formRef.current?.reset());

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    submitTo(`/forgot-password/verify?email=${encodeURIComponent(email)}`);
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-email`}>Email address</Label>
        <Input
          id={`${uid}-email`}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          autoFocus
          required
          leadingIcon={
            <Mail className="size-[18px] text-brand-500" strokeWidth={1.75} />
          }
        />
      </div>

      <SubmitButton pending={pending} className="mt-10">
        Send verification code
      </SubmitButton>
    </form>
  );
}
