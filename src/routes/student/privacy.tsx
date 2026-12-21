import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const PrivacyTerms = React.lazy(() => import("@/pages/student/PrivacyTerms"));

function RouteComponent() {
  return <StudentRoute><PrivacyTerms /></StudentRoute>;
}

export const Route = createFileRoute("/student/privacy")({
  component: RouteComponent,
});
