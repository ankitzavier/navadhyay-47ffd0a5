import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const AboutNavadhyay = React.lazy(() => import("@/pages/student/AboutNavadhyay"));

function RouteComponent() {
  return <StudentRoute><AboutNavadhyay /></StudentRoute>;
}

export const Route = createFileRoute("/student/about")({
  component: RouteComponent,
});
