import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const Expenses = React.lazy(() => import("@/pages/admin/Expenses"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><Expenses /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/admin/expenses")({
  component: RouteComponent,
});
