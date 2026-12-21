import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const Calculator = React.lazy(() => import("@/pages/student/Calculator"));

function RouteComponent() {
  return <StudentRoute><Calculator /></StudentRoute>;
}

export const Route = createFileRoute("/student/calculator")({
  component: RouteComponent,
});
