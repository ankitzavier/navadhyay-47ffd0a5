import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const Leaderboard = React.lazy(() => import("@/pages/student/Leaderboard"));

function RouteComponent() {
  return <StudentRoute><Leaderboard /></StudentRoute>;
}

export const Route = createFileRoute("/student/leaderboard")({
  component: RouteComponent,
});
