/** Canonical same-origin path, or "/" when the value could leave this site. */
export function oauthReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  const origin = "https://app.invalid";
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin || target.pathname.startsWith("//")) return "/";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/";
  }
}

export const OAUTH_CONSENT_PATH = "/.lovable/oauth/consent";
const OAUTH_RETURN_KEY = "navadhyay_oauth_return";
const OAUTH_RETURN_TTL_MS = 15 * 60 * 1000;

/** Only the consent page (with its authorization_id) may be a post-sign-in return target. */
export function consentReturnPath(value: unknown): string | null {
  const path = oauthReturnPath(value);
  return path.startsWith(OAUTH_CONSENT_PATH + "?") ? path : null;
}

/** Remember the consent URL so every sign-in method (password, signup email, Google) comes back to it. */
export function rememberOAuthReturn(value: unknown, now = Date.now()): void {
  const path = consentReturnPath(value);
  if (!path) return;
  localStorage.setItem(OAUTH_RETURN_KEY, JSON.stringify({ path, at: now }));
}

export function pendingOAuthReturn(now = Date.now()): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(OAUTH_RETURN_KEY) || "null");
    if (!saved || typeof saved.at !== "number" || now - saved.at > OAUTH_RETURN_TTL_MS) return null;
    return consentReturnPath(saved.path);
  } catch {
    return null;
  }
}

export function clearOAuthReturn(): void {
  localStorage.removeItem(OAUTH_RETURN_KEY);
}
