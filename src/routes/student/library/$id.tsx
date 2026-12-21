import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AuthedRoute } from "@/components/routing/RouteGuards";

const LibraryDetail = React.lazy(() => import("@/pages/student/LibraryDetail"));

function RouteComponent() {
  return <AuthedRoute><LibraryDetail /></AuthedRoute>;
}

export const Route = createFileRoute("/student/library/$id")({
  component: RouteComponent,
});
