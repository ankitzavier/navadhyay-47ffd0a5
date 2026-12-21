import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const StaffManagement = React.lazy(() => import("@/pages/StaffManagement"));

function RouteComponent() {
  return <AdminRoute><StaffManagement /></AdminRoute>;
}

export const Route = createFileRoute("/staff")({
  component: RouteComponent,
});
