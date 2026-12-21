import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentSaves = React.lazy(() => import("@/pages/student/StudentSaves"));

function RouteComponent() {
  return <StudentRoute><StudentSaves /></StudentRoute>;
}

export const Route = createFileRoute("/student/saves")({
  component: RouteComponent,
});
