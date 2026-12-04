"use client";

import { useId, useRef, type FormEvent } from "react";
import Link from "next/link";
import { EyeOff, Mail } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { useSimulatedSubmit } from "@/lib/hooks/use-simulated-submit";
import { PasswordInput } from "./password-input";

export function LoginForm() {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { pending, submitTo } = useSimulatedSubmit();

  useResetOnHide(() => formRef.current?.reset());

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitTo("/properties");
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-email`}>Email address</Label>
          <Input
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your work email"
            required
            leadingIcon={
              <Mail className="size-[18px] text-brand-500" strokeWidth={1.75} />
            }
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-password`}>Password</Label>
          <PasswordInput
            id={`${uid}-password`}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            leadingIcon={
              <EyeOff
                className="size-[18px] text-ink-subtle"
                strokeWidth={1.75}
              />
            }
          />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2 text-body text-ink">
          <Checkbox name="remember" />
          Keep sign in
        </label>
        <Link
          href="/forgot-password"
          className="rounded text-body text-brand-500 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          Forgot password?
        </Link>
      </div>

      <SubmitButton pending={pending} className="mt-10">
        Sign in
      </SubmitButton>
    </form>
  );
}
