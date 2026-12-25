import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

const KINDS = ["listing", "library", "hostel", "pg"] as const;

export default defineTool({
  name: "search_places",
  title: "Search Navadhyay",
  description:
    "Search Navadhyay's public discovery summaries: libraries, hostels, PGs and marketplace listings (books, notes). Returns title, city, pin code and price only; contact details are never included.",
  inputSchema: {
    query: z.string().max(120).default("").describe("Search words such as a city, area, pin code, book title or place name. Empty returns recent results."),
    kind: z.enum(KINDS).optional().describe("Limit results to one type."),
    limit: z.number().int().min(1).max(40).default(20).describe("Maximum number of results."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, kind, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.rpc("search_public_discovery", { _q: query, _limit: 40 });
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const rows = ((data ?? []) as Array<Record<string, unknown>>)
      .filter((row) => !kind || row["kind"] === kind)
      .slice(0, limit)
      .map((row) => ({
        id: String(row["id"]),
        kind: String(row["kind"]),
        title: String(row["title"] ?? ""),
        subtitle: row["subtitle"] ? String(row["subtitle"]) : null,
        city: row["city"] ? String(row["city"]) : null,
        pin_code: row["pin_code"] ? String(row["pin_code"]) : null,
        price: typeof row["price"] === "number" ? row["price"] : null,
        verified: row["is_verified"] === true,
      }));
    return {
      content: [{ type: "text", text: rows.length ? JSON.stringify(rows) : "No matching results." }],
      structuredContent: { results: rows },
    };
  },
});
