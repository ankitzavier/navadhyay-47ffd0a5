import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentMore = React.lazy(() => import("@/pages/student/StudentMore"));

function RouteComponent() {
  return <StudentRoute><StudentMore /></StudentRoute>;
}

export const Route = createFileRoute("/student/more")({
  component: RouteComponent,
});
