"use client";

import { useSearchParams } from "next/navigation";

export function SentToEmail() {
  const email = useSearchParams().get("email");

  return (
    <p>
      Enter the verification code sent to{" "}
      {email ? <span className="text-ink">{email}</span> : "your email"}.
    </p>
  );
}
