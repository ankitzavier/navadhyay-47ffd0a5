import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const BlogIndex = React.lazy(() => import("@/pages/Blog").then(m => ({ default: m.BlogIndex })));

function RouteComponent() {
  return <SuspenseWrapper><BlogIndex /></SuspenseWrapper>;
}

export const Route = createFileRoute("/blog/")({
  component: RouteComponent,
});
