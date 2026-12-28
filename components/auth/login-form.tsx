"use client";

import { useId, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Mail } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { authApi, authKeys } from "@/lib/api/auth";
import { propertyHref } from "@/lib/api/workspace";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { PasswordInput } from "./password-input";

export function LoginForm() {
  const uid = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);

  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: (account) => {
      queryClient.removeQueries();
      queryClient.invalidateQueries({ queryKey: authKeys.me });
      const [only] = account.properties;
      router.replace(
        account.properties.length === 1 ? propertyHref(only) : "/properties",
      );
    },
  });

  useResetOnHide(() => {
    formRef.current?.reset();
    login.reset();
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    login.mutate({
      email: String(form.get("email")),
      password: String(form.get("password")),
      keepSignedIn: form.get("remember") === "on",
    });
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col">
      <FormAlert error={login.error} className="mb-6" />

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

      <SubmitButton pending={login.isPending} className="mt-10">
        Sign in
      </SubmitButton>
    </form>
  );
}
