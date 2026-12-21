import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { AuthedRoute, SuspenseWrapper } from "@/components/routing/RouteGuards";
import { useAuth } from "@/contexts/AuthContext";

const Explore = React.lazy(() => import("@/pages/student/Explore"));
const PublicDiscovery = React.lazy(() => import("@/pages/PublicDiscovery"));

function RouteComponent() {
  const { user } = useAuth();
  return user ? <AuthedRoute><Explore /></AuthedRoute> : <SuspenseWrapper><PublicDiscovery /></SuspenseWrapper>;
}

export const Route = createFileRoute("/student/explore")({
  component: RouteComponent,
});
