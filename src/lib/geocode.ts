import { useEffect, useState } from 'react';

/** Free OpenStreetMap (Nominatim) lookup, cached in localStorage; India only. */
const KEY = 'navadhyay-geo-v1';
type Pt = { lat: number; lng: number } | null;
const read = (): Record<string, Pt> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

export function placeQuery(p: { area?: string | null; city?: string | null; pin_code?: string | null }) {
  return [p.area, p.city, p.pin_code].filter((x) => x && String(x).trim()).join(', ');
}

let chain: Promise<unknown> = Promise.resolve();
export function geocode(q: string, pin?: string | null): Promise<Pt> {
  const k = (q + '|' + (pin || '')).toLowerCase();
  const cache = read();
  if (k in cache) return Promise.resolve(cache[k]);
  const run = async (): Promise<Pt> => {
    const tryUrl = async (params: string) => {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&${params}`, { headers: { Accept: 'application/json' } });
      const j = r.ok ? await r.json() : [];
      return j[0] ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
    };
    let pt = q ? await tryUrl(`q=${encodeURIComponent(q + ', India')}`) : null;
    if (!pt && pin && /^\d{6}$/.test(pin)) { await new Promise((r) => setTimeout(r, 1100)); pt = await tryUrl(`postalcode=${pin}`); }
    const c = read(); c[k] = pt; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {}
    await new Promise((r) => setTimeout(r, 1100)); // respect 1 req/sec
    return pt;
  };
  const p = chain.then(run, run);
  chain = p.catch(() => null);
  return p;
}

/** Fills missing latitude/longitude from area/city/pin so pins appear on the map. */
export function useFilledCoords<T extends { id: string; latitude?: number | null; longitude?: number | null; area?: string | null; city?: string | null; pin_code?: string | null; hide_address?: boolean; kind?: string }>(items: T[]): T[] {
  const [filled, setFilled] = useState<Record<string, Pt>>({});
  useEffect(() => {
    let alive = true;
    items.filter((it) => it.kind !== 'people' && !it.hide_address && typeof it.latitude !== 'number' && (it.city || it.pin_code)).slice(0, 25).forEach((it) => {
      geocode(placeQuery(it), it.pin_code).then((pt) => { if (alive && pt) setFilled((f) => ({ ...f, [it.id]: pt })); });
    });
    return () => { alive = false; };
  }, [items]);
  return items.map((it) => {
    const pt = filled[it.id];
    if (typeof it.latitude === 'number' || !pt) return it;
    // tiny offset so items in the same area don't stack exactly
    const j = (parseInt(it.id.slice(0, 4), 16) % 100) / 20000;
    return { ...it, latitude: pt.lat + j, longitude: pt.lng - j };
  });
}
