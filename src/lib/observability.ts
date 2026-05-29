// Observability: Sentry (errors) + PostHog (product analytics)
// ────────────────────────────────────────────────────────────
// Paste your keys below. Both are PUBLISHABLE (safe to commit).
//   Sentry DSN: https://sentry.io  → Project Settings → Client Keys (DSN)
//   PostHog Project API Key: https://app.posthog.com → Project Settings → Project API Key
// Leave empty string to disable.

export const SENTRY_DSN = "";
export const POSTHOG_KEY = "";
export const POSTHOG_HOST = "https://us.i.posthog.com";

import * as Sentry from "@sentry/react";
import posthog from "posthog-js";

const isProd = import.meta.env.PROD;
const isPreviewIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isPreviewHost =
  typeof window !== "undefined" &&
  (window.location.hostname.includes("id-preview--") ||
    window.location.hostname.includes("lovableproject.com"));

// Skip analytics inside Lovable preview to avoid noise
const shouldInit = isProd && !isPreviewIframe && !isPreviewHost;

export function initObservability() {
  if (!shouldInit) return;

  if (SENTRY_DSN) {
    Sentry.init({
      dsn: SENTRY_DSN,
      tracesSampleRate: 0.2,
      replaysSessionSampleRate: 0.05,
      replaysOnErrorSampleRate: 1.0,
      integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
    });
  }

  if (POSTHOG_KEY) {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      capture_pageview: true,
      capture_pageleave: true,
      persistence: "localStorage",
    });
  }
}

export function identifyUser(userId: string, traits?: Record<string, unknown>) {
  if (!shouldInit) return;
  if (SENTRY_DSN) Sentry.setUser({ id: userId, ...(traits as any) });
  if (POSTHOG_KEY) posthog.identify(userId, traits);
}

export function resetUser() {
  if (!shouldInit) return;
  if (SENTRY_DSN) Sentry.setUser(null);
  if (POSTHOG_KEY) posthog.reset();
}

export function trackEvent(event: string, props?: Record<string, unknown>) {
  if (!shouldInit || !POSTHOG_KEY) return;
  posthog.capture(event, props);
}

export { Sentry, posthog };
