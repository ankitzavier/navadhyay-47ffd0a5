import { createFileRoute } from "@tanstack/react-router";
import { AdminOnboardingRoute } from "@/components/routing/RouteGuards";

function RouteComponent() {
  return <AdminOnboardingRoute />;
}

export const Route = createFileRoute("/onboarding")({
  component: RouteComponent,
});
