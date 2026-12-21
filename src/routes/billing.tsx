import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const Billing = React.lazy(() => import("@/pages/Billing"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><Billing /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/billing")({
  component: RouteComponent,
});
