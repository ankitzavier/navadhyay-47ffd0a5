import { createFileRoute } from "@tanstack/react-router";
import { MarketplaceRedirect } from "@/components/routing/RouteGuards";

function RouteComponent() {
  return <MarketplaceRedirect />;
}

export const Route = createFileRoute("/student/search")({
  component: RouteComponent,
});
