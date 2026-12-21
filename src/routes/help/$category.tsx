import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const HelpCenter = React.lazy(() => import("@/pages/help/HelpCenter"));

function RouteComponent() {
  return <SuspenseWrapper><HelpCenter /></SuspenseWrapper>;
}

export const Route = createFileRoute("/help/$category")({
  component: RouteComponent,
});
