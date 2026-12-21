import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const StudentScanner = React.lazy(() => import("@/pages/student/StudentScanner"));

function RouteComponent() {
  return <StudentRoute><StudentScanner /></StudentRoute>;
}

export const Route = createFileRoute("/student/scanner")({
  component: RouteComponent,
});
