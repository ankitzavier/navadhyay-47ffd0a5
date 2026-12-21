import { createFileRoute } from "@tanstack/react-router";
import { useAuthRedirect } from "@/components/routing/RouteGuards";
import { useAuth } from "@/contexts/AuthContext";
import Landing from "@/pages/Landing";

function RouteComponent() {
  const { user } = useAuth();
  const getRedirect = useAuthRedirect();
  return user ? getRedirect() : <Landing />;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ property: "og:url", content: "https://navadhyay.lovable.app/" }],
    links: [{ rel: "canonical", href: "https://navadhyay.lovable.app/" }],
  }),
  component: RouteComponent,
});
