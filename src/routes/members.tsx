import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const Members = React.lazy(() => import("@/pages/Members"));

function RouteComponent() {
  return <AdminRoute><Members /></AdminRoute>;
}

export const Route = createFileRoute("/members")({
  component: RouteComponent,
});
