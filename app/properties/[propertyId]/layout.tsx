import { Suspense } from "react";
import { PmsShell } from "@/components/pms/pms-shell";
import { PageSpinner } from "@/components/ui/page-spinner";
import { WorkspaceProvider } from "@/components/workspace/workspace-provider";

type PropertyLayoutProps = LayoutProps<"/properties/[propertyId]">;

export default function PropertyLayout({
  children,
  params,
}: PropertyLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh bg-canvas">
          <PageSpinner />
        </div>
      }
    >
      <PropertyShell params={params}>{children}</PropertyShell>
    </Suspense>
  );
}

async function PropertyShell({ children, params }: PropertyLayoutProps) {
  const { propertyId } = await params;

  return (
    <WorkspaceProvider key={propertyId} routeKey={propertyId}>
      <PmsShell>{children}</PmsShell>
    </WorkspaceProvider>
  );
}
