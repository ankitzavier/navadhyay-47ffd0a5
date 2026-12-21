import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { LegacyTheme, SuspenseWrapper } from "@/components/routing/RouteGuards";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";

const MasterAdmin = React.lazy(() => import("@/pages/admin/MasterAdmin"));

function RouteComponent() {
  const { user } = useAuth();
  return user ? <LegacyTheme><SuspenseWrapper><MasterAdmin /></SuspenseWrapper></LegacyTheme> : <Navigate to="/auth" replace />;
}

export const Route = createFileRoute("/master-admin")({
  component: RouteComponent,
});
