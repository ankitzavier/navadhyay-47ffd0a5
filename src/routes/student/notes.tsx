import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentNotes = React.lazy(() => import("@/pages/student/StudentNotes"));

function RouteComponent() {
  return <StudentRoute><StudentNotes /></StudentRoute>;
}

export const Route = createFileRoute("/student/notes")({
  component: RouteComponent,
});
