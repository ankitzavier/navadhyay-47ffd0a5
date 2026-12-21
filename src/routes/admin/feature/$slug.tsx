import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const UpcomingFeature = React.lazy(() => import("@/pages/admin/UpcomingFeature"));

function RouteComponent() {
  return <AdminRoute><UpcomingFeature /></AdminRoute>;
}

export const Route = createFileRoute("/admin/feature/$slug")({
  component: RouteComponent,
});
