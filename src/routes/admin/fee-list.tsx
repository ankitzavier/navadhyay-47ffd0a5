import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const FeeList = React.lazy(() => import("@/pages/admin/FeeList"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><FeeList /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/admin/fee-list")({
  component: RouteComponent,
});
