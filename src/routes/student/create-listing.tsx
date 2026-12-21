import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const CreateListing = React.lazy(() => import("@/pages/student/CreateListingWizard"));

function RouteComponent() {
  return <StudentRoute><CreateListing /></StudentRoute>;
}

export const Route = createFileRoute("/student/create-listing")({
  component: RouteComponent,
});
