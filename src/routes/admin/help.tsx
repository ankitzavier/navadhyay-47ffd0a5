import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return <Navigate to="/help/owners" replace />;
}

export const Route = createFileRoute("/admin/help")({
  component: RouteComponent,
});
