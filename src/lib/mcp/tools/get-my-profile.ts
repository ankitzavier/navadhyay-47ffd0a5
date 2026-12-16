import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_my_profile",
  title: "My profile",
  description: "Get the signed-in user's own public Navadhyay profile (username, display name, city) and account role.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const [profile, roles] = await Promise.all([
      supabase.from("profiles_public").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    if (profile.error) return { content: [{ type: "text", text: profile.error.message }], isError: true };
    const row = (profile.data ?? {}) as Record<string, unknown>;
    const text = (key: string) => (typeof row[key] === "string" && row[key] ? String(row[key]) : null);
    const result = {
      username: text("username"),
      display_name: text("display_name"),
      city: text("city"),
      roles: ((roles.data ?? []) as Array<{ role: string }>).map((r) => String(r.role)),
    };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: { profile: result } };
  },
});
