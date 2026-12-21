import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";

const BlogPostPage = React.lazy(() => import("@/pages/Blog").then(m => ({ default: m.BlogPostPage })));

function RouteComponent() {
  return <SuspenseWrapper><BlogPostPage /></SuspenseWrapper>;
}

export const Route = createFileRoute("/blog/$slug")({
  component: RouteComponent,
});
