import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Timetable = React.lazy(() => import("@/pages/admin/Timetable"));

function RouteComponent() {
  return <AdminRoute><Timetable /></AdminRoute>;
}

export const Route = createFileRoute("/admin/timetable")({
  component: RouteComponent,
});
