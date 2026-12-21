import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return <Navigate to="/help/students" replace />;
}

export const Route = createFileRoute("/student/help")({
  component: RouteComponent,
});
