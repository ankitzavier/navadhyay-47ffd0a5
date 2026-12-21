import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const UserProfile = React.lazy(() => import("@/pages/UserProfile"));

function RouteComponent() {
  return <SuspenseWrapper><UserProfile /></SuspenseWrapper>;
}

export const Route = createFileRoute("/u/$username")({
  component: RouteComponent,
});
