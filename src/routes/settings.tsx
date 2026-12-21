import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Settings = React.lazy(() => import("@/pages/Settings"));

function RouteComponent() {
  return <AdminRoute><Settings /></AdminRoute>;
}

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});
