import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentChatHub = React.lazy(() => import("@/pages/student/StudentChatHub"));

function RouteComponent() {
  return <StudentRoute><StudentChatHub /></StudentRoute>;
}

export const Route = createFileRoute("/student/chat-hub")({
  component: RouteComponent,
});
