import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps";
const KINDS = ["library", "pg", "hostel", "coaching"] as const;
type Kind = (typeof KINDS)[number];
const LABELS: Record<Kind, string> = {
  library: "study library",
  pg: "PG for students",
  hostel: "student hostel",
  coaching: "coaching institute",
};

export type NearbyPlace = {
  id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  reviews: number;
  url: string | null;
};

// Google Places is usage-billed: results are cached for 6 hours per kind and area.
const cache = new Map<string, { at: number; data: { places: NearbyPlace[] } }>();

const InputSchema = z.object({ kind: z.string().optional(), area: z.string().optional() });

export const googleNearby = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data: body }): Promise<{ places: NearbyPlace[] }> => {
    const kind: Kind = (KINDS as readonly string[]).includes(body.kind ?? "") ? (body.kind as Kind) : "library";
    const area = String(body.area ?? "")
      .replace(/[^\p{L}\p{N} ,.-]/gu, "")
      .trim()
      .slice(0, 80);
    if (area.length < 2) throw new Error("Area required");
    const key = `${kind}|${area.toLowerCase()}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.data;

    const LOVABLE_API_KEY = process.env["LOVABLE_API_KEY"];
    const GOOGLE_MAPS_API_KEY = process.env["GOOGLE_MAPS_API_KEY"];
    if (!LOVABLE_API_KEY || !GOOGLE_MAPS_API_KEY) throw new Error("Google Maps not configured");

    const r = await fetch(`${GATEWAY_URL}/places/v1/places:searchText`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": GOOGLE_MAPS_API_KEY,
        "Content-Type": "application/json",
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri",
      },
      body: JSON.stringify({
        textQuery: `${LABELS[kind]} in ${area}, India`,
        maxResultCount: 10,
        regionCode: "IN",
        languageCode: "en",
      }),
    });
    if (!r.ok) {
      console.error(`Gateway [${r.status}]: ${await r.text()}`);
      throw new Error("Google request failed");
    }
    const j = (await r.json()) as { places?: Array<Record<string, any>> };
    const data = {
      places: (j.places ?? []).map((p) => ({
        id: String(p["id"]),
        name: p["displayName"]?.text ?? "",
        address: p["formattedAddress"] ?? "",
        lat: p["location"]?.latitude ?? null,
        lng: p["location"]?.longitude ?? null,
        rating: p["rating"] ?? null,
        reviews: p["userRatingCount"] ?? 0,
        url: p["googleMapsUri"] ?? null,
      })),
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  });
