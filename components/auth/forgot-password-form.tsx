"use client";

import { useId, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { authApi } from "@/lib/api/auth";
import { saveRecovery } from "@/lib/auth/recovery";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";

export function ForgotPasswordForm() {
  const uid = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const send = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: (_, email) => {
      saveRecovery({ email });
      router.push(`/forgot-password/verify?email=${encodeURIComponent(email)}`);
    },
  });

  useResetOnHide(() => {
    formRef.current?.reset();
    send.reset();
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    send.mutate(String(new FormData(e.currentTarget).get("email")).trim());
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col">
      <FormAlert error={send.error} className="mb-6" />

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

      <SubmitButton pending={send.isPending} className="mt-10">
        Send verification code
      </SubmitButton>
    </form>
  );
}
