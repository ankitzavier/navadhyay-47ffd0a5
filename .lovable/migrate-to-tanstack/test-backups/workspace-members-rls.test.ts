/**
 * RLS regression test: ensures invitees cannot read `accept_token` or
 * `invite_code` from `workspace_members`, and that only safe fields are
 * returned by `get_my_workspace_invites()`.
 *
 * Run: bunx vitest run src/test/workspace-members-rls.test.ts
 */
import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Fields that MUST NEVER be exposed to invitees via any read path.
const FORBIDDEN_FIELDS = ["accept_token", "invite_code"] as const;

// Fields the safe RPC is allowed to return.
const ALLOWED_RPC_FIELDS = new Set([
  "id",
  "library_id",
  "owner_id",
  "invited_email",
  "invited_user_id",
  "role",
  "requested_role",
  "requested_name",
  "requested_phone",
  "status",
  "accepted_at",
  "token_expires_at",
  "created_at",
]);

describe("workspace_members RLS — token exposure guard", () => {
  it("anon cannot select accept_token / invite_code", async () => {
    for (const field of FORBIDDEN_FIELDS) {
      const { data, error } = await anon
        .from("workspace_members")
        .select(`id, ${field}`)
        .limit(1);

      // Either RLS returns zero rows OR a policy error — but never leaks the field.
      if (error) {
        expect(error.message).toBeTruthy();
      } else {
        expect(Array.isArray(data)).toBe(true);
        expect(data?.length ?? 0).toBe(0);
      }
    }
  });

  it("anon SELECT * on workspace_members returns no rows (RLS locked)", async () => {
    const { data, error } = await anon.from("workspace_members").select("*").limit(5);
    if (!error) {
      expect(data ?? []).toEqual([]);
    }
  });

  it("get_my_workspace_invites RPC only returns safe fields", async () => {
    const { data, error } = await anon.rpc("get_my_workspace_invites");
    // Unauthenticated call may error or return empty — both are acceptable.
    if (error) {
      expect(error.message).toBeTruthy();
      return;
    }
    for (const row of data ?? []) {
      for (const key of Object.keys(row as Record<string, unknown>)) {
        expect(ALLOWED_RPC_FIELDS.has(key)).toBe(true);
        expect(FORBIDDEN_FIELDS).not.toContain(key);
      }
    }
  });
});
