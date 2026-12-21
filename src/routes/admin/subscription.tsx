import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";

const AdminSubscription = React.lazy(() => import("@/pages/admin/AdminSubscription"));

function RouteComponent() {
  const { user, role } = useAuth();
  return user && role === 'admin' ? <SuspenseWrapper><AdminSubscription /></SuspenseWrapper> : <Navigate to="/auth" replace />;
}

export const Route = createFileRoute("/admin/subscription")({
  component: RouteComponent,
});
