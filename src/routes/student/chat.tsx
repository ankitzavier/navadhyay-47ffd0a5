import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentChat = React.lazy(() => import("@/pages/student/StudentChat"));

function RouteComponent() {
  return <StudentRoute><StudentChat /></StudentRoute>;
}

export const Route = createFileRoute("/student/chat")({
  component: RouteComponent,
});
