import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const OAuthConsent = React.lazy(() => import("@/pages/OAuthConsent"));

function RouteComponent() {
  return <SuspenseWrapper><OAuthConsent /></SuspenseWrapper>;
}

export const Route = createFileRoute("/.lovable/oauth/consent")({
  component: RouteComponent,
});
