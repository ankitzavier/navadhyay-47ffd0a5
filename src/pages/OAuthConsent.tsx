import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { clearOAuthReturn, rememberOAuthReturn } from "@/lib/oauth-return-path";

type AuthorizationDetails = {
  client?: { name?: string | null; client_name?: string | null } | null;
  redirect_uri?: string | null;
  scope?: string | null;
  redirect_url?: string | null;
  redirect_to?: string | null;
};
type OAuthResult = { data: AuthorizationDetails | null; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails(id: string): Promise<OAuthResult>;
  approveAuthorization(id: string): Promise<OAuthResult>;
  denyAuthorization(id: string): Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

const SCOPE_LABELS: Record<string, string> = {
  openid: "Confirm who you are",
  profile: "Share your basic profile",
  email: "Share your email address",
};

function hostOf(url?: string | null) {
  try { return url ? new URL(url).host : null; } catch { return null; }
}

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) return setError("This connection link is missing its request ID. Start again from your AI assistant.");
      const { data: sess } = await supabase.auth.getSession();
      if (!active) return;
      const next = window.location.pathname + window.location.search;
      if (!sess.session) {
        rememberOAuthReturn(next);
        navigate("/auth?mode=login&next=" + encodeURIComponent(next), { replace: true });
        return;
      }
      clearOAuthReturn();
      setEmail(sess.session.user.email ?? null);
      try {
        const { data, error } = await oauth().getAuthorizationDetails(authorizationId);
        if (!active) return;
        if (error) return setError("This connection request is invalid or has expired. Start again from your AI assistant.");
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) { window.location.href = immediate; return; }
        setDetails(data ?? {});
      } catch {
        if (active) setError("We could not load this connection request. Please try again.");
      }
    })();
    return () => { active = false; };
  }, [authorizationId, navigate]);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      const { data, error } = approve
        ? await oauth().approveAuthorization(authorizationId)
        : await oauth().denyAuthorization(authorizationId);
      const target = data?.redirect_url ?? data?.redirect_to;
      if (error || !target) {
        setBusy(false);
        return setError(approve ? "Could not approve this connection. Please try again." : "Could not cancel this connection. Please try again.");
      }
      window.location.href = target;
    } catch {
      setBusy(false);
      setError("Something went wrong. Please try again.");
    }
  }

  async function switchAccount() {
    rememberOAuthReturn(window.location.pathname + window.location.search);
    await supabase.auth.signOut();
    window.location.href = "/auth?mode=login";
  }

  const clientName = details?.client?.name || details?.client?.client_name || "An app";
  const host = hostOf(details?.redirect_uri);
  const scopes = (details?.scope ?? "").split(/\s+/).filter(Boolean);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="font-display text-xl font-semibold text-foreground">
            {details ? `Connect ${clientName} to Navadhyay` : "Connect to Navadhyay"}
          </h1>
        </div>

        {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {!details && !error && <p className="text-sm text-muted-foreground">Loading connection request…</p>}

        {details && (
          <>
            <p className="text-sm text-muted-foreground">
              {clientName} will be able to use Navadhyay as you: search places and listings, and read your own profile and listings.
            </p>
            {host && <p className="text-xs text-muted-foreground">Sends you back to <span className="font-medium text-foreground">{host}</span></p>}
            {scopes.length > 0 && (
              <ul className="space-y-1 text-sm text-foreground">
                {scopes.map((scope) => (
                  <li key={scope}>• {SCOPE_LABELS[scope] ?? `Additional permission requested: ${scope}`}</li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">This does not bypass Navadhyay's permissions. Contact details stay private.</p>
            {email && (
              <p className="text-xs text-muted-foreground">
                Signed in as <span className="font-medium text-foreground">{email}</span>.{" "}
                <button type="button" onClick={switchAccount} className="underline underline-offset-2">Use another account</button>
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <Button className="flex-1" disabled={busy} onClick={() => decide(true)}>Approve</Button>
              <Button className="flex-1" variant="outline" disabled={busy} onClick={() => decide(false)}>Cancel connection</Button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
