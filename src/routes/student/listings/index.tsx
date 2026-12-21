import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AuthedRoute } from "@/components/routing/RouteGuards";

const StudentListings = React.lazy(() => import("@/pages/student/StudentListings"));

function RouteComponent() {
  return <AuthedRoute><StudentListings /></AuthedRoute>;
}

export const Route = createFileRoute("/student/listings/")({
  component: RouteComponent,
});
