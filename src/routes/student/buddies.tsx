import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudyBuddies = React.lazy(() => import("@/pages/student/StudyBuddies"));

function RouteComponent() {
  return <StudentRoute><StudyBuddies /></StudentRoute>;
}

export const Route = createFileRoute("/student/buddies")({
  component: RouteComponent,
});
