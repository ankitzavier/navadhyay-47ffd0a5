import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const More = React.lazy(() => import("@/pages/More"));

function RouteComponent() {
  return <AdminRoute><More /></AdminRoute>;
}

export const Route = createFileRoute("/more")({
  component: RouteComponent,
});
