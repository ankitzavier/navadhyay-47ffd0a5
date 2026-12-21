import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const JoinWorkspace = React.lazy(() => import("@/pages/JoinWorkspace"));

function RouteComponent() {
  return <SuspenseWrapper><JoinWorkspace /></SuspenseWrapper>;
}

export const Route = createFileRoute("/join/$code")({
  component: RouteComponent,
});
