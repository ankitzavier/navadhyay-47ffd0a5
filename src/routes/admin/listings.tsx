import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const AdminListings = React.lazy(() => import("@/pages/admin/AdminListings"));

function RouteComponent() {
  return <AdminRoute><AdminListings /></AdminRoute>;
}

export const Route = createFileRoute("/admin/listings")({
  component: RouteComponent,
});
