import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const PrivacyTerms = React.lazy(() => import("@/pages/student/PrivacyTerms"));

function RouteComponent() {
  return <AdminRoute><PrivacyTerms /></AdminRoute>;
}

export const Route = createFileRoute("/admin/privacy")({
  component: RouteComponent,
});
