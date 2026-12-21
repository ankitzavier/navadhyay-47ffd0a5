import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const MyLibrary = React.lazy(() => import("@/pages/student/MyLibrary"));

function RouteComponent() {
  return <StudentRoute><MyLibrary /></StudentRoute>;
}

export const Route = createFileRoute("/student/my-library")({
  component: RouteComponent,
});
