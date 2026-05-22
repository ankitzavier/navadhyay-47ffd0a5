/** Haversine distance in km between two lat/lng points. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type DiscoveryMode = 'nearby' | 'all';

export interface Coords { lat: number; lng: number }

const MODE_KEY = 'discovery_mode';
const COORDS_KEY = 'user_coords';

export function setDiscoveryMode(mode: DiscoveryMode, coords?: Coords) {
  try {
    sessionStorage.setItem(MODE_KEY, mode);
    if (coords) sessionStorage.setItem(COORDS_KEY, JSON.stringify(coords));
    else sessionStorage.removeItem(COORDS_KEY);
  } catch {}
}

export function getDiscoveryMode(): DiscoveryMode {
  try {
    return (sessionStorage.getItem(MODE_KEY) as DiscoveryMode) || 'all';
  } catch {
    return 'all';
  }
}

export function getUserCoords(): Coords | null {
  try {
    const raw = sessionStorage.getItem(COORDS_KEY);
    return raw ? (JSON.parse(raw) as Coords) : null;
  } catch {
    return null;
  }
}

/** Request browser geolocation. Resolves with coords or rejects with reason. */
export function requestGeolocation(timeoutMs = 8000): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
