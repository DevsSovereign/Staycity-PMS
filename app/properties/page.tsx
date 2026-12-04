import type { Metadata } from "next";
import { PropertyCard } from "@/components/properties/property-card";
import { WorkspaceHeader } from "@/components/properties/workspace-header";
import { properties } from "@/lib/data/properties";

export const metadata: Metadata = {
  title: "Choose a property",
};

export default function ChoosePropertyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <WorkspaceHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-6 pt-16 pb-16">
        <header className="text-center">
          <h1 className="text-title text-ink">Choose a property</h1>
          <p className="mt-2 text-[1.0625rem] text-ink-muted">
            Select the property you want to manage. You can switch properties
            later.
          </p>
        </header>

        <ul className="mt-11 flex flex-col gap-5">
          {properties.map((property) => (
            <li key={property.id}>
              <PropertyCard property={property} />
            </li>
          ))}
        </ul>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Only properties you have access to appear here.
        </p>
      </main>
    </div>
  );
}
