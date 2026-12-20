import { Suspense } from "react";
import type { Metadata } from "next";
import { ContactSupport } from "@/components/help/contact-support";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Contact Support",
};

export default function ContactSupportSectionPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ContactSupport />
    </Suspense>
  );
}
