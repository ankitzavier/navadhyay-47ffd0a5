import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentHome = React.lazy(() => import("@/pages/student/StudentHome"));

function RouteComponent() {
  return <StudentRoute><StudentHome /></StudentRoute>;
}

export const Route = createFileRoute("/student/home")({
  component: RouteComponent,
});
