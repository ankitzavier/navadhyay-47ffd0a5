import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Dashboard = React.lazy(() => import("@/pages/Dashboard"));

function RouteComponent() {
  return <AdminRoute><Dashboard /></AdminRoute>;
}

export const Route = createFileRoute("/dashboard")({
  component: RouteComponent,
});
