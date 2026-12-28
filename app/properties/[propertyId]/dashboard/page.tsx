import type { Metadata } from "next";
import { DashboardRoute } from "@/components/dashboard/dashboard-route";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return <DashboardRoute />;
}
