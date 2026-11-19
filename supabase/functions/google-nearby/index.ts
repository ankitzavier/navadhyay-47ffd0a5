import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_maps';
const cache = new Map<string, { at: number; data: unknown }>();
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization') ?? '';
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: 'Sign in required' }, 401);

    const body = await req.json().catch(() => ({}));
    const kind = ['library', 'pg', 'hostel', 'coaching'].includes(body.kind) ? body.kind : 'library';
    const area = String(body.area ?? '').replace(/[^\p{L}\p{N} ,.-]/gu, '').trim().slice(0, 80);
    if (area.length < 2) return json({ error: 'Area required' }, 400);
    const label = { library: 'study library', pg: 'PG for students', hostel: 'student hostel', coaching: 'coaching institute' }[kind];
    const key = `${kind}|${area.toLowerCase()}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 6 * 3600_000) return json(hit.data);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const GOOGLE_MAPS_API_KEY = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!LOVABLE_API_KEY || !GOOGLE_MAPS_API_KEY) return json({ error: 'Google Maps not configured' }, 500);

    const r = await fetch(`${GATEWAY_URL}/places/v1/places:searchText`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`, 'X-Connection-Api-Key': GOOGLE_MAPS_API_KEY, 'Content-Type': 'application/json',
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri',
      },
      body: JSON.stringify({ textQuery: `${label} in ${area}, India`, maxResultCount: 10, regionCode: 'IN', languageCode: 'en' }),
    });
    if (!r.ok) { const t = await r.text(); console.error(`Gateway [${r.status}]: ${t}`); return json({ error: 'Google request failed', status: r.status, details: t }, r.status); }
    const j = await r.json();
    const data = { places: (j.places ?? []).map((p: any) => ({
      id: p.id, name: p.displayName?.text ?? '', address: p.formattedAddress ?? '', lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null,
      rating: p.rating ?? null, reviews: p.userRatingCount ?? 0, url: p.googleMapsUri ?? null,
    })) };
    cache.set(key, { at: Date.now(), data });
    return json(data);
  } catch (e) {
    console.error(e); return json({ error: String(e) }, 500);
  }
});
