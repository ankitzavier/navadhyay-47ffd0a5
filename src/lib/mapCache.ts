/**
 * Lightweight offline-first cache for map lookups.
 *
 * Persists in localStorage so repeat searches / reverse-geocodes on the same
 * device return instantly and continue to work when the network is weak.
 *
 * Also stores "downloaded for offline" location snapshots — used by
 * MapPreview to render a rich cached card when navigator.onLine is false.
 */

type LatLng = { lat: number; lng: number };

const REV_KEY = 'nav_rev_geocode_v1';   // "lat,lng" → { address, ts }
const FWD_KEY = 'nav_fwd_geocode_v1';   // query → { lat, lng, address, ts }
const OFFLINE_KEY = 'nav_offline_locations_v1'; // id → snapshot
const TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

const round = (n: number) => Math.round(n * 10000) / 10000; // ~11m precision

function readMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch { return {}; }
}
function writeMap<T>(key: string, data: Record<string, T>) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

/* ---------- Reverse geocode ---------- */

export function getCachedReverse(lat: number, lng: number): string | null {
  const map = readMap<{ address: string; ts: number }>(REV_KEY);
  const hit = map[`${round(lat)},${round(lng)}`];
  if (!hit) return null;
  if (Date.now() - hit.ts > TTL_MS) return null;
  return hit.address;
}
export function setCachedReverse(lat: number, lng: number, address: string) {
  const map = readMap<{ address: string; ts: number }>(REV_KEY);
  map[`${round(lat)},${round(lng)}`] = { address, ts: Date.now() };
  writeMap(REV_KEY, map);
}

/* ---------- Forward geocode / pin coords ---------- */

export function getCachedForward(query: string): (LatLng & { address?: string }) | null {
  const k = query.trim().toLowerCase();
  if (!k) return null;
  const map = readMap<{ lat: number; lng: number; address?: string; ts: number }>(FWD_KEY);
  const hit = map[k];
  if (!hit) return null;
  if (Date.now() - hit.ts > TTL_MS) return null;
  return { lat: hit.lat, lng: hit.lng, address: hit.address };
}
export function setCachedForward(query: string, coords: LatLng, address?: string) {
  const k = query.trim().toLowerCase();
  if (!k) return;
  const map = readMap<{ lat: number; lng: number; address?: string; ts: number }>(FWD_KEY);
  map[k] = { ...coords, address, ts: Date.now() };
  writeMap(FWD_KEY, map);
}

/* ---------- Offline-saved locations (Settings toggle) ---------- */

export interface OfflineLocation {
  id: string;         // stable id (library id / user id / custom)
  name: string;       // display label
  address: string;
  lat?: number;
  lng?: number;
  savedAt: number;
}

export function listOfflineLocations(): OfflineLocation[] {
  const map = readMap<OfflineLocation>(OFFLINE_KEY);
  return Object.values(map).sort((a, b) => b.savedAt - a.savedAt);
}
export function getOfflineLocation(id: string): OfflineLocation | null {
  const map = readMap<OfflineLocation>(OFFLINE_KEY);
  return map[id] ?? null;
}
export function saveOfflineLocation(loc: Omit<OfflineLocation, 'savedAt'>) {
  const map = readMap<OfflineLocation>(OFFLINE_KEY);
  map[loc.id] = { ...loc, savedAt: Date.now() };
  writeMap(OFFLINE_KEY, map);
}
export function removeOfflineLocation(id: string) {
  const map = readMap<OfflineLocation>(OFFLINE_KEY);
  delete map[id];
  writeMap(OFFLINE_KEY, map);
}

/** Approximate on-device bytes used by a single cached location. */
export function estimateLocationBytes(id: string): number {
  const map = readMap<OfflineLocation>(OFFLINE_KEY);
  const entry = map[id];
  if (!entry) return 0;
  try { return JSON.stringify({ [id]: entry }).length * 2; } catch { return 0; }
}

/** Clear every offline location snapshot. Returns bytes freed. */
export function clearAllOfflineLocations(): number {
  const before = (() => { try { return (localStorage.getItem(OFFLINE_KEY)?.length ?? 0) * 2; } catch { return 0; } })();
  try { localStorage.removeItem(OFFLINE_KEY); } catch {}
  return before;
}

/** Clear cached geocoding results (forward + reverse). Returns bytes freed. */
export function clearGeocodeCaches(): number {
  const size = (k: string) => { try { return (localStorage.getItem(k)?.length ?? 0) * 2; } catch { return 0; } };
  const before = size(FWD_KEY) + size(REV_KEY);
  try { localStorage.removeItem(FWD_KEY); localStorage.removeItem(REV_KEY); } catch {}
  return before;
}

/** Clear everything this module stores. Returns bytes freed. */
export function clearAllOfflineData(): number {
  return clearAllOfflineLocations() + clearGeocodeCaches();
}

/** Human-friendly byte label, shared with the Settings UI. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


/* ---------- Storage estimation ---------- */

/**
 * Rough on-device footprint of our offline caches, in bytes.
 * Uses UTF-16 length of the serialised localStorage payload — good
 * enough to give the user a friendly "≈ 12 KB saved" indicator.
 */
export function estimateOfflineStorage(): {
  bytes: number;
  label: string;
  breakdown: { offline: number; forward: number; reverse: number };
} {
  const raw = (k: string) => {
    try { return localStorage.getItem(k)?.length ?? 0; } catch { return 0; }
  };
  const offline = raw(OFFLINE_KEY) * 2;
  const forward = raw(FWD_KEY) * 2;
  const reverse = raw(REV_KEY) * 2;
  const bytes = offline + forward + reverse;
  const label = bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return { bytes, label, breakdown: { offline, forward, reverse } };
}

/**
 * Best-effort lookup: try exact query cache, then a rough address→coords
 * cache produced by past pin-picker sessions.
 */
export function lookupCachedLocation(query: string): (LatLng & { address?: string }) | null {
  const direct = getCachedForward(query);
  if (direct) return direct;
  // scan reverse map for a formatted_address containing the query
  const rev = readMap<{ address: string; ts: number }>(REV_KEY);
  const needle = query.trim().toLowerCase();
  if (!needle) return null;
  for (const [k, v] of Object.entries(rev)) {
    if (v.address?.toLowerCase().includes(needle)) {
      const [lat, lng] = k.split(',').map(Number);
      return { lat, lng, address: v.address };
    }
  }
  return null;
}
