import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const OwnersLanding = React.lazy(() => import("@/pages/OwnersLanding"));

function RouteComponent() {
  return <SuspenseWrapper><OwnersLanding /></SuspenseWrapper>;
}

export const Route = createFileRoute("/business/")({
  component: RouteComponent,
});
