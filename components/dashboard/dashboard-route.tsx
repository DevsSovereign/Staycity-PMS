"use client";

import { useWorkspace } from "@/components/workspace/workspace-provider";
import { OperationsDashboard } from "./operations-dashboard";
import { SetupDashboard } from "./setup-dashboard";

export function DashboardRoute() {
  const { property } = useWorkspace();
  return property.dashboardStage === "OPERATIONS" ? (
    <OperationsDashboard />
  ) : (
    <SetupDashboard />
  );
}
