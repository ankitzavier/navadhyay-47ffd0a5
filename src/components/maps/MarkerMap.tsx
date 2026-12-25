import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

// Free, keyless vector tiles from OpenFreeMap rendered with MapLibre.
(maplibregl as any).setWorkerUrl?.(workerUrl);

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  emoji?: string;
  /** Hex color for the marker pin (e.g. '#ef4444'). */
  color?: string;
}

interface MarkerMapProps {
  markers: MapMarkerItem[];
  onMarkerClick?: (id: string) => void;
  height?: number | string;
  className?: string;
  fitToMarkers?: boolean;
  center?: { lat: number; lng: number };
  userLocation?: { lat: number; lng: number } | null;
  selectedId?: string | null;
}

const DEFAULT_CENTER = { lat: 25.5941, lng: 85.1376 };
const STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/positron';
const STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

const pinEl = (color: string, active: boolean, title?: string) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', title || 'Place');
  const s = active ? 40 : 32;
  el.style.cssText = `width:${s}px;height:${Math.round(s * 1.3)}px;cursor:pointer;background:none;border:0;padding:0;transition:transform .2s`;
  el.innerHTML = `<svg viewBox='0 0 34 44' width='100%' height='100%'><path d='M17 2C9.27 2 3 8.27 3 16c0 10.5 14 26 14 26s14-15.5 14-26C31 8.27 24.73 2 17 2z' fill='${color}' stroke='white' stroke-width='2'/><circle cx='17' cy='16' r='5.5' fill='white'/></svg>`;
  return el;
};

const MarkerMap = ({ markers, onMarkerClick, height = 480, className = '', fitToMarkers = true, center, userLocation, selectedId }: MarkerMapProps) => {
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRefs = useRef<maplibregl.Marker[]>([]);
  const userRef = useRef<maplibregl.Marker | null>(null);
  const fittedKeyRef = useRef<string | null>(null);
  const focusedKeyRef = useRef<string | null>(null);
  const clickRef = useRef(onMarkerClick);
  clickRef.current = onMarkerClick;
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { theme } = useTheme() as any;
  const dark = theme === 'dark';

  useEffect(() => {
    if (!divRef.current) return;
    try {
      const c = center || (markers[0] ? { lat: markers[0].lat, lng: markers[0].lng } : DEFAULT_CENTER);
      const map = new maplibregl.Map({
        container: divRef.current,
        style: dark ? STYLE_DARK : STYLE_LIGHT,
        center: [c.lng, c.lat],
        zoom: 12,
        attributionControl: { compact: true },
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
      map.on('load', () => setLoaded(true));
      map.on('error', (e) => { if (!map.loaded()) setError(e?.error?.message ? 'Map load nahi hua' : null); });
      mapRef.current = map;
      fittedKeyRef.current = null;
      focusedKeyRef.current = null;
      return () => { map.remove(); mapRef.current = null; setLoaded(false); };
    } catch {
      setError('Map load nahi hua');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return undefined;
  }, [dark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRefs.current.forEach((m) => m.remove());
    markerRefs.current = markers.map((m) => {
      const el = pinEl(m.color || '#2563eb', m.id === selectedId, m.title);
      el.addEventListener('click', (e) => { e.stopPropagation(); clickRef.current?.(m.id); });
      return new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([m.lng, m.lat]).addTo(map);
    });
    // Inline arrays, selection, and location updates must not reset the camera.
    const markersKey = JSON.stringify(markers.map((m) => [m.id, m.lat, m.lng]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
    if (!fitToMarkers || fittedKeyRef.current === markersKey) return;
    fittedKeyRef.current = markersKey;
    if (markers.length > 1) {
      const b = new maplibregl.LngLatBounds();
      markers.forEach((m) => b.extend([m.lng, m.lat]));
      if (userLocation) b.extend([userLocation.lng, userLocation.lat]);
      map.fitBounds(b, { padding: 40, maxZoom: 15, duration: 0 });
    } else if (markers.length === 1) {
      map.jumpTo({ center: [markers[0].lng, markers[0].lat], zoom: 14 });
    }
  }, [markers, selectedId, fitToMarkers, userLocation, dark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) {
      focusedKeyRef.current = null;
      return;
    }
    const m = markers.find((x) => x.id === selectedId);
    if (!m) return;
    const focusedKey = JSON.stringify([m.id, m.lat, m.lng]);
    if (focusedKeyRef.current === focusedKey) return;
    focusedKeyRef.current = focusedKey;
    map.easeTo({ center: [m.lng, m.lat], zoom: Math.max(map.getZoom(), 15), duration: 400 });
  }, [selectedId, markers, dark]);

  useEffect(() => {
    const map = mapRef.current;
    userRef.current?.remove();
    userRef.current = null;
    if (!map || !userLocation) return;
    const el = document.createElement('div');
    el.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid white;box-shadow:0 0 0 6px rgba(37,99,235,.25)';
    userRef.current = new maplibregl.Marker({ element: el }).setLngLat([userLocation.lng, userLocation.lat]).addTo(map);
  }, [userLocation, dark]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-border bg-muted ${className}`}>
      <div ref={divRef} style={{ height, width: '100%' }} />
      {!loaded && !error && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <MapPin className="h-5 w-5 text-accent" />
          <span className="text-xs text-muted-foreground">Loading map…</span>
        </div>
      )}
      {error && <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-destructive">{error}</div>}
    </div>
  );
};

export default MarkerMap;
