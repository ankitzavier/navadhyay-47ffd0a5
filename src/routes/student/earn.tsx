import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const EarnMoney = React.lazy(() => import("@/pages/student/EarnMoney"));

function RouteComponent() {
  return <StudentRoute><EarnMoney /></StudentRoute>;
}

export const Route = createFileRoute("/student/earn")({
  component: RouteComponent,
});
