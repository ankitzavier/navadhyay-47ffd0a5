import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const Ranking = React.lazy(() => import("@/pages/student/Ranking"));

function RouteComponent() {
  return <StudentRoute><Ranking /></StudentRoute>;
}

export const Route = createFileRoute("/student/ranking")({
  component: RouteComponent,
});
