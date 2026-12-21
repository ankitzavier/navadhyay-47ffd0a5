import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const PrivacyTerms = React.lazy(() => import("@/pages/student/PrivacyTerms"));

function RouteComponent() {
  return <SuspenseWrapper><PrivacyTerms /></SuspenseWrapper>;
}

export const Route = createFileRoute("/privacy")({
  component: RouteComponent,
});
