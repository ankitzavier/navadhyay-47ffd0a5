import { createFileRoute } from "@tanstack/react-router";
import { useAuthRedirect } from "@/components/routing/RouteGuards";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import RoleSelection from "@/components/RoleSelection";

function RouteComponent() {
  const { user, role } = useAuth();
  const getRedirect = useAuthRedirect();
  return user ? (role ? getRedirect() : <RoleSelection />) : <Navigate to="/auth" replace />;
}

export const Route = createFileRoute("/select-role")({
  component: RouteComponent,
});
