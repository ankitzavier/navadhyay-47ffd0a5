import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const Scanner = React.lazy(() => import("@/pages/Scanner"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><Scanner /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/scanner")({
  component: RouteComponent,
});
