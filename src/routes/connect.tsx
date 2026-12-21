import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const ConnectAgents = React.lazy(() => import("@/pages/ConnectAgents"));

function RouteComponent() {
  return <SuspenseWrapper><ConnectAgents /></SuspenseWrapper>;
}

export const Route = createFileRoute("/connect")({
  component: RouteComponent,
});
