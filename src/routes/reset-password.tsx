import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const ResetPassword = React.lazy(() => import("@/pages/ResetPassword"));

function RouteComponent() {
  return <SuspenseWrapper><ResetPassword /></SuspenseWrapper>;
}

export const Route = createFileRoute("/reset-password")({
  component: RouteComponent,
});
