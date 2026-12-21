import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Workspace = React.lazy(() => import("@/pages/admin/Workspace"));

function RouteComponent() {
  return <AdminRoute><Workspace /></AdminRoute>;
}

export const Route = createFileRoute("/workspace")({
  component: RouteComponent,
});
