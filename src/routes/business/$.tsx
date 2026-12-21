import { createFileRoute } from "@tanstack/react-router";
import { BusinessAlias } from "@/components/routing/RouteGuards";

function RouteComponent() {
  return <BusinessAlias />;
}

export const Route = createFileRoute("/business/$")({
  component: RouteComponent,
});
