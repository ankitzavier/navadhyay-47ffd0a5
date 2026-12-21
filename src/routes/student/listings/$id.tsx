import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AuthedRoute } from "@/components/routing/RouteGuards";

const ListingDetail = React.lazy(() => import("@/pages/student/ListingDetail"));

function RouteComponent() {
  return <AuthedRoute><ListingDetail /></AuthedRoute>;
}

export const Route = createFileRoute("/student/listings/$id")({
  component: RouteComponent,
});
