import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { SuspenseWrapper } from "@/components/routing/RouteGuards";
import { Navigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";

const AdminPending = React.lazy(() => import("@/pages/AdminPending"));

function RouteComponent() {
  const { user } = useAuth();
  return user ? <SuspenseWrapper><AdminPending /></SuspenseWrapper> : <Navigate to="/auth" replace />;
}

export const Route = createFileRoute("/admin/pending")({
  component: RouteComponent,
});
