import { createFileRoute } from "@tanstack/react-router";
import { useAuthRedirect } from "@/components/routing/RouteGuards";
import { useAuth } from "@/contexts/AuthContext";
import Auth from "@/pages/Auth";

function RouteComponent() {
  const { user } = useAuth();
  const getRedirect = useAuthRedirect();
  return user ? getRedirect() : <Auth />;
}

export const Route = createFileRoute("/auth")({
  component: RouteComponent,
});
