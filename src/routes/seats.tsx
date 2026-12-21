import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Seats = React.lazy(() => import("@/pages/Seats"));

function RouteComponent() {
  return <AdminRoute><Seats /></AdminRoute>;
}

export const Route = createFileRoute("/seats")({
  component: RouteComponent,
});
