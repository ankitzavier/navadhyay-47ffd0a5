import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const AttendanceHistory = React.lazy(() => import("@/pages/AttendanceHistory"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><AttendanceHistory /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/attendance-history")({
  component: RouteComponent,
});
