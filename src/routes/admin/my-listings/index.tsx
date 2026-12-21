import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const MyListings = React.lazy(() => import("@/pages/owner/MyListings"));

function RouteComponent() {
  return <AdminRoute><MyListings /></AdminRoute>;
}

export const Route = createFileRoute("/admin/my-listings/")({
  component: RouteComponent,
});
