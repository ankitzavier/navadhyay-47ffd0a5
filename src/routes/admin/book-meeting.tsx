import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const BrandMeeting = React.lazy(() => import("@/pages/admin/BrandMeeting"));

function RouteComponent() {
  return <SuspenseWrapper><BrandMeeting /></SuspenseWrapper>;
}

export const Route = createFileRoute("/admin/book-meeting")({
  component: RouteComponent,
});
