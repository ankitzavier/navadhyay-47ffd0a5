import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const MembershipRequests = React.lazy(() => import("@/pages/MembershipRequests"));

function RouteComponent() {
  return <AdminRoute><MembershipRequests /></AdminRoute>;
}

export const Route = createFileRoute("/membership-requests")({
  component: RouteComponent,
});
