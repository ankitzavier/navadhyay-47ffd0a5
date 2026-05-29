import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initObservability, Sentry } from "./lib/observability";

initObservability();

const AppWithBoundary = Sentry.withErrorBoundary(App, {
  fallback: ({ error, resetError }) => (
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
  ),
});

createRoot(document.getElementById("root")!).render(<AppWithBoundary />);
