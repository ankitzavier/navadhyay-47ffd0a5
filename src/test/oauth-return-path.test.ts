import { beforeEach, describe, expect, it } from "vitest";
import { clearOAuthReturn, consentReturnPath, oauthReturnPath, pendingOAuthReturn, rememberOAuthReturn } from "@/lib/oauth-return-path";

const consent = "/.lovable/oauth/consent?authorization_id=abc";

describe("OAuth return path", () => {
  beforeEach(() => clearOAuthReturn());

  it("rejects paths that could leave the site", () => {
    expect(oauthReturnPath("//evil.example")).toBe("/");
    expect(oauthReturnPath("/\\evil.example/")).toBe("/");
    expect(oauthReturnPath("https://evil.example")).toBe("/");
    expect(oauthReturnPath(consent)).toBe(consent);
  });

  it("only returns to the consent page after sign-in", () => {
    expect(consentReturnPath(consent)).toBe(consent);
    expect(consentReturnPath("/master-admin")).toBeNull();
    rememberOAuthReturn("/master-admin");
    expect(pendingOAuthReturn()).toBeNull();
  });

  it("keeps the consent URL for 15 minutes only", () => {
    rememberOAuthReturn(consent, 1_000);
    expect(pendingOAuthReturn(1_000 + 14 * 60_000)).toBe(consent);
    expect(pendingOAuthReturn(1_000 + 16 * 60_000)).toBeNull();
  });
});
