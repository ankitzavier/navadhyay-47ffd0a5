import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AuthedRoute } from "@/components/routing/RouteGuards";

const PlaceDetail = React.lazy(() => import("@/pages/student/PlaceDetail"));

function RouteComponent() {
  return <AuthedRoute><PlaceDetail /></AuthedRoute>;
}

export const Route = createFileRoute("/student/place/$kind/$id")({
  component: RouteComponent,
});
