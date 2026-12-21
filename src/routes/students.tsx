import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Students = React.lazy(() => import("@/pages/Students"));

function RouteComponent() {
  return <AdminRoute><Students /></AdminRoute>;
}

export const Route = createFileRoute("/students")({
  component: RouteComponent,
});
