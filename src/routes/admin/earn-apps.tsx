import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const ManageEarnApps = React.lazy(() => import("@/pages/admin/ManageEarnApps"));

function RouteComponent() {
  return <AdminRoute><ManageEarnApps /></AdminRoute>;
}

export const Route = createFileRoute("/admin/earn-apps")({
  component: RouteComponent,
});
