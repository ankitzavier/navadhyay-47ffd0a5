import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudyTimer = React.lazy(() => import("@/pages/student/StudyTimer"));

function RouteComponent() {
  return <StudentRoute><StudyTimer /></StudentRoute>;
}

export const Route = createFileRoute("/student/study-timer")({
  component: RouteComponent,
});
