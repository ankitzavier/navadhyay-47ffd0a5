import { useEffect, useState } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useProfilePresence } from "@/hooks/useProfilePresence";
import { useOwnPresence } from "@/hooks/usePresence";
import LaunchBanner from "@/components/LaunchBanner";
import NotFound from "@/pages/NotFound";
import { LoadingScreen } from "@/components/routing/RouteGuards";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { initObservability, Sentry } from "@/lib/observability";

// ported from main.tsx
initObservability();

const SITE_TITLE = "Library, PG & Hostel Near Me for Students | Navadhyay";
const SITE_DESCRIPTION =
  "Find a study library, PG, hostel or coaching near you anywhere in India. Sell books & notes, track study hours and earn online — free on Navadhyay.";
const OG_IMAGE =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/765d7d32-4acb-4959-9dc4-804e8739ed24";

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Navadhyay",
  url: "https://navadhyay.lovable.app/",
  inLanguage: "en-IN",
  description:
    "Find study libraries, PGs, hostels and coaching near you anywhere in India, sell books and notes, and earn online.",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://navadhyay.lovable.app/student/explore?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Navadhyay",
  url: "https://navadhyay.lovable.app/",
  areaServed: "IN",
  description: "India's student super app for libraries, PGs, hostels, coaching, notes and earning.",
};

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { title: SITE_TITLE },
      { name: "description", content: SITE_DESCRIPTION },
      { name: "author", content: "Navadhyay" },
      {
        name: "keywords",
        content:
          "library near me, library near me for self study, study room near me, pg near me, pg hostel near me, paying guest near me, coaching near me, sell old books online India, student notes",
      },
      { property: "og:site_name", content: "Navadhyay" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SITE_DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
      { name: "theme-color", content: "#6366f1" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Navadhyay" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
    ],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(WEBSITE_JSON_LD) },
      { type: "application/ld+json", children: JSON.stringify(ORGANIZATION_JSON_LD) },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// Signed-in session, live profile and presence sync; pages render once the session is known.
function AppShell() {
  const { loading } = useAuth();
  // Realtime profile sync — username/avatar updates propagate instantly to every cached query
  useProfilePresence();
  // Track this user's own online presence so partners see correct online/offline state
  useOwnPresence();
  if (loading) return <LoadingScreen />;
  return <Outlet />;
}

// ported from main.tsx
function AppCrashFallback({ error, resetError }: { error: unknown; resetError: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <h1 className="text-xl font-bold text-foreground mb-2">Kuch toot gaya 😔</h1>
      <p className="text-sm text-muted-foreground mb-4 max-w-sm">
        {error instanceof Error ? error.message : "Unexpected error"}
      </p>
      <button
        onClick={resetError}
        className="px-4 py-2 rounded-lg bg-accent text-accent-foreground text-sm font-medium"
      >
        Try again
      </button>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Saved cache: revisits open instantly from the browser's storage (browser only).
  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      key: "navadhyay-query-cache-v1",
      throttleTime: 1500,
    }),
  );

  return (
    <Sentry.ErrorBoundary
      fallback={({ error, resetError }) => <AppCrashFallback error={error} resetError={resetError} />}
    >
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister,
          maxAge: 1000 * 60 * 60 * 24, // keep cache up to 24h between visits
          buster: "v1",
        }}
      >
        <TooltipProvider>
          <ThemeProvider>
            <Toaster />
            <Sonner />
            <AuthProvider>
              <LaunchBanner />
              <AppShell />
            </AuthProvider>
          </ThemeProvider>
        </TooltipProvider>
      </PersistQueryClientProvider>
    </Sentry.ErrorBoundary>
  );
}

function RootErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-xl font-bold text-foreground mb-2">This page didn't load</h1>
        <p className="text-sm text-muted-foreground mb-5">
          Something went wrong on our side. You can try again or go back home.
        </p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
          >
            Try again
          </button>
          <Link
            to="/"
            className="px-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm font-medium"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
