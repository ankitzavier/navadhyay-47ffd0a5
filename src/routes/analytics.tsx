import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute, PremiumGate } from "@/components/routing/RouteGuards";

const Analytics = React.lazy(() => import("@/pages/Analytics"));

function RouteComponent() {
  return <AdminRoute><PremiumGate><Analytics /></PremiumGate></AdminRoute>;
}

export const Route = createFileRoute("/analytics")({
  component: RouteComponent,
});
