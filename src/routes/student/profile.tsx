import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentProfile = React.lazy(() => import("@/pages/student/StudentProfile"));

function RouteComponent() {
  return <StudentRoute><StudentProfile /></StudentRoute>;
}

export const Route = createFileRoute("/student/profile")({
  component: RouteComponent,
});
