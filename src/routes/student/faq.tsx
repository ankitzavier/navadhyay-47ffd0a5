import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const FAQ = React.lazy(() => import("@/pages/student/FAQ"));

function RouteComponent() {
  return <StudentRoute><FAQ /></StudentRoute>;
}

export const Route = createFileRoute("/student/faq")({
  component: RouteComponent,
});
