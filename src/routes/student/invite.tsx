import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const InviteFriends = React.lazy(() => import("@/pages/student/InviteFriends"));

function RouteComponent() {
  return <StudentRoute><InviteFriends /></StudentRoute>;
}

export const Route = createFileRoute("/student/invite")({
  component: RouteComponent,
});
