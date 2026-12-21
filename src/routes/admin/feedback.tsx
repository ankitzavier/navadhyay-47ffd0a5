import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const SendFeedback = React.lazy(() => import("@/pages/admin/SendFeedback"));

function RouteComponent() {
  return <AdminRoute><SendFeedback /></AdminRoute>;
}

export const Route = createFileRoute("/admin/feedback")({
  component: RouteComponent,
});
