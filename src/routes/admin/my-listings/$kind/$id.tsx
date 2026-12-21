import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const ListingEditor = React.lazy(() => import("@/pages/owner/ListingEditor"));

function RouteComponent() {
  return <AdminRoute><ListingEditor /></AdminRoute>;
}

export const Route = createFileRoute("/admin/my-listings/$kind/$id")({
  component: RouteComponent,
});
