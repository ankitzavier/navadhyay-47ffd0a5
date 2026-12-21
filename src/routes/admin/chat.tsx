import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AdminRoute } from "@/components/routing/RouteGuards";

const AdminChat = React.lazy(() => import("@/pages/AdminChat"));

function RouteComponent() {
  return <AdminRoute><AdminChat /></AdminRoute>;
}

export const Route = createFileRoute("/admin/chat")({
  component: RouteComponent,
});
