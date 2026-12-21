import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { StudentRoute } from "@/components/routing/RouteGuards";

const ListingUnderReview = React.lazy(() => import("@/pages/student/ListingUnderReview"));

function RouteComponent() {
  return <StudentRoute><ListingUnderReview /></StudentRoute>;
}

export const Route = createFileRoute("/student/listings/under-review/$id")({
  component: RouteComponent,
});
