import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_listings",
  title: "My listings and earnings",
  description:
    "List the signed-in user's own marketplace listings with their status, plus earnings (the total price of listings marked sold; payments happen offline).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("listings")
      .select("id, type, title, price, city, area, approval_status, sold_at, views, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(100);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    let earned = 0;
    let sold = 0;
    let active = 0;
    const listings = ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const price = Number(row["price"]) > 0 ? Number(row["price"]) : 0;
      if (row["sold_at"]) { sold += 1; earned += price; } else { active += 1; }
      return {
        id: String(row["id"]),
        type: row["type"] ? String(row["type"]) : null,
        title: String(row["title"] ?? ""),
        price,
        city: row["city"] ? String(row["city"]) : null,
        area: row["area"] ? String(row["area"]) : null,
        approval_status: row["approval_status"] ? String(row["approval_status"]) : null,
        sold: Boolean(row["sold_at"]),
        views: typeof row["views"] === "number" ? row["views"] : 0,
        created_at: row["created_at"] ? String(row["created_at"]) : null,
      };
    });
    const summary = { earned_inr: earned, sold, active };
    return {
      content: [{ type: "text", text: JSON.stringify({ summary, listings }) }],
      structuredContent: { summary, listings },
    };
  },
});
