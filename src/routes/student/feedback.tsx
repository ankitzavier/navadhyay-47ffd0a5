import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const Feedback = React.lazy(() => import("@/pages/student/Feedback"));

function RouteComponent() {
  return <StudentRoute><Feedback /></StudentRoute>;
}

export const Route = createFileRoute("/student/feedback")({
  component: RouteComponent,
});
