import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudyTracker = React.lazy(() => import("@/pages/student/StudyTracker"));

function RouteComponent() {
  return <StudentRoute><StudyTracker /></StudentRoute>;
}

export const Route = createFileRoute("/student/study-tracker")({
  component: RouteComponent,
});
