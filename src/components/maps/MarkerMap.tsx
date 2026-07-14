import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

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
  /** When provided, renders a blue dot for the user's live location. */
  userLocation?: { lat: number; lng: number } | null;
  /** Externally controlled selected marker id — map will pan/highlight when this changes. */
  selectedId?: string | null;
}

let mapsLoaderPromise: Promise<any> | null = null;
function loadGoogleMaps(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).google?.maps) {
    return Promise.resolve((window as any).google);
  }
  if (mapsLoaderPromise) return mapsLoaderPromise;
  const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const channel = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID as string | undefined;
  if (!key) return Promise.reject(new Error('Google Maps key missing'));
  mapsLoaderPromise = new Promise((resolve, reject) => {
    (window as any).__navInitMap = () => resolve((window as any).google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__navInitMap${channel ? `&channel=${channel}` : ''}`;
    s.async = true; s.defer = true;
    s.onerror = () => reject(new Error('Failed to load Google Maps'));
    document.head.appendChild(s);
  });
  return mapsLoaderPromise;
}

const DEFAULT_CENTER = { lat: 25.5941, lng: 85.1376 };

/** Dark map style palette that matches the deep-navy app theme. */
const DARK_STYLES: any[] = [
  { elementType: 'geometry', stylers: [{ color: '#0f1e33' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f1e33' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8fa3c7' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c3355' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#b6c6e2' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a1425' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#152847' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#153d33' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#2a4576' }] },
];

/** Build a colored SVG drop-pin data URL, optionally scaled up for a "selected" state. */
function pinIcon(color: string, scale = 1) {
  const w = Math.round(34 * scale);
  const h = Math.round(44 * scale);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 34 44'><defs><filter id='s' x='-20%' y='-20%' width='140%' height='140%'><feDropShadow dx='0' dy='1.5' stdDeviation='1.4' flood-opacity='0.45'/></filter></defs><path filter='url(%23s)' d='M17 2C9.27 2 3 8.27 3 16c0 10.5 14 26 14 26s14-15.5 14-26C31 8.27 24.73 2 17 2z' fill='${color}' stroke='white' stroke-width='2'/><circle cx='17' cy='16' r='5.5' fill='white'/></svg>`;
  return `data:image/svg+xml;utf8,${svg.replace(/#/g, '%23')}`;
}

/** Smooth eased pan using requestAnimationFrame. */
function smoothPanTo(map: any, target: { lat: number; lng: number }, duration = 550) {
  const start = map.getCenter();
  if (!start) { map.panTo(target); return; }
  const from = { lat: start.lat(), lng: start.lng() };
  const t0 = performance.now();
  const ease = (t: number) => 1 - Math.pow(1 - t, 3); // easeOutCubic
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / duration);
    const k = ease(t);
    map.setCenter({
      lat: from.lat + (target.lat - from.lat) * k,
      lng: from.lng + (target.lng - from.lng) * k,
    });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const MarkerMap = ({ markers, onMarkerClick, height = 480, className = '', fitToMarkers = true, center, userLocation, selectedId }: MarkerMapProps) => {
  const { theme } = useTheme();
  const divRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerObjs = useRef<Record<string, any>>({});
  const userMarkerRef = useRef<any>(null);
  const userPulseRef = useRef<any>(null);
  const onMarkerClickRef = useRef(onMarkerClick);
  const fittedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { onMarkerClickRef.current = onMarkerClick; }, [onMarkerClick]);

  useEffect(() => {
    let mounted = true;
    loadGoogleMaps().then((google) => {
      if (!mounted || !divRef.current) return;
      const map = new google.maps.Map(divRef.current, {
        center: center || DEFAULT_CENTER,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
        styles: theme === 'dark' ? DARK_STYLES : undefined,
        gestureHandling: 'greedy',
      });
      mapRef.current = map;
      setLoading(false);
    }).catch((e) => { setError(e.message); setLoading(false); });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-style map on theme change
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setOptions({ styles: theme === 'dark' ? DARK_STYLES : [] });
  }, [theme]);

  const markersKey = markers.map((m) => `${m.id}@${m.lat.toFixed(5)},${m.lng.toFixed(5)}`).join('|');

  useEffect(() => {
    const google = (window as any).google;
    if (!google?.maps || !mapRef.current) return;

    // Clear existing
    Object.values(markerObjs.current).forEach((m: any) => m.setMap(null));
    markerObjs.current = {};

    if (markers.length === 0) { fittedRef.current = false; return; }

    const bounds = new google.maps.LatLngBounds();
    markers.forEach((m) => {
      const isNew = !seenIdsRef.current.has(m.id);
      seenIdsRef.current.add(m.id);
      const marker = new google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map: mapRef.current,
        title: m.title || '',
        icon: m.color
          ? { url: pinIcon(m.color, m.id === selectedId ? 1.25 : 1), scaledSize: new google.maps.Size(Math.round(34 * (m.id === selectedId ? 1.25 : 1)), Math.round(44 * (m.id === selectedId ? 1.25 : 1))), anchor: new google.maps.Point(Math.round(17 * (m.id === selectedId ? 1.25 : 1)), Math.round(42 * (m.id === selectedId ? 1.25 : 1))) }
          : undefined,
        label: !m.color && m.emoji ? { text: m.emoji, fontSize: '18px' } : undefined,
        animation: isNew ? google.maps.Animation.DROP : undefined,
      });
      marker.addListener('click', () => {
        try {
          // brief bounce for feedback
          marker.setAnimation(google.maps.Animation.BOUNCE);
          window.setTimeout(() => marker.setAnimation(null), 700);
          smoothPanTo(mapRef.current, { lat: m.lat, lng: m.lng });
          const z = mapRef.current?.getZoom?.() || 0;
          if (z < 15) mapRef.current?.setZoom(15);
        } catch {}
        onMarkerClickRef.current?.(m.id);
      });
      markerObjs.current[m.id] = marker;
      bounds.extend({ lat: m.lat, lng: m.lng });
    });
    if (userLocation) bounds.extend(userLocation);
    if (fitToMarkers && !fittedRef.current) {
      if (markers.length === 1 && !userLocation) {
        mapRef.current.setCenter({ lat: markers[0].lat, lng: markers[0].lng });
        mapRef.current.setZoom(15);
      } else {
        mapRef.current.fitBounds(bounds, 60);
      }
      fittedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markersKey, fitToMarkers, selectedId]);

  // User location: dot + pulsing ring overlay
  useEffect(() => {
    const google = (window as any).google;
    if (!google?.maps || !mapRef.current) return;
    if (userMarkerRef.current) { userMarkerRef.current.setMap(null); userMarkerRef.current = null; }
    if (userPulseRef.current) { userPulseRef.current.setMap(null); userPulseRef.current = null; }
    if (!userLocation) return;

    userMarkerRef.current = new google.maps.Marker({
      position: userLocation,
      map: mapRef.current,
      title: 'You',
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: '#2563eb',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
      },
      zIndex: 9999,
    });

    // Pulsing ring via OverlayView
    class PulseOverlay extends google.maps.OverlayView {
      private div?: HTMLDivElement;
      private pos: any;
      constructor(pos: any) { super(); this.pos = pos; }
      onAdd() {
        const div = document.createElement('div');
        div.className = 'nv-map-pulse';
        div.style.cssText = 'position:absolute;width:22px;height:22px;border-radius:50%;background:#2563eb;opacity:0.55;transform:translate(-50%,-50%);pointer-events:none;animation:nvMapPulse 1.8s ease-out infinite;';
        this.div = div;
        this.getPanes()!.overlayLayer.appendChild(div);
      }
      draw() {
        if (!this.div) return;
        const proj = this.getProjection();
        if (!proj) return;
        const p = proj.fromLatLngToDivPixel(new google.maps.LatLng(this.pos.lat, this.pos.lng));
        if (!p) return;
        this.div.style.left = `${p.x}px`;
        this.div.style.top = `${p.y}px`;
      }
      onRemove() { this.div?.remove(); this.div = undefined; }
    }
    userPulseRef.current = new PulseOverlay(userLocation);
    userPulseRef.current.setMap(mapRef.current);
  }, [userLocation]);

  // Externally selected marker → smooth pan
  useEffect(() => {
    if (!mapRef.current || !selectedId) return;
    const m = markers.find((x) => x.id === selectedId);
    if (!m) return;
    smoothPanTo(mapRef.current, { lat: m.lat, lng: m.lng });
    const z = mapRef.current.getZoom?.() || 0;
    if (z < 15) mapRef.current.setZoom(15);
    // small bounce
    const google = (window as any).google;
    const mk = markerObjs.current[selectedId];
    if (google && mk) {
      mk.setAnimation(google.maps.Animation.BOUNCE);
      window.setTimeout(() => mk.setAnimation(null), 800);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, markersKey]);

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-border bg-muted ${className}`}>
      <style>{`
        @keyframes nvMapPulse {
          0% { transform: translate(-50%,-50%) scale(0.6); opacity: 0.6; }
          70% { transform: translate(-50%,-50%) scale(3.4); opacity: 0; }
          100% { transform: translate(-50%,-50%) scale(3.4); opacity: 0; }
        }
        @keyframes nvMapShimmer {
          0% { background-position: -400px 0; }
          100% { background-position: 400px 0; }
        }
      `}</style>
      <div ref={divRef} style={{ height, width: '100%' }} />
      {loading && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2"
          style={{
            background: theme === 'dark'
              ? 'linear-gradient(90deg, #0f1e33 0%, #1c3355 50%, #0f1e33 100%)'
              : 'linear-gradient(90deg, #eef2f7 0%, #f8fafc 50%, #eef2f7 100%)',
            backgroundSize: '800px 100%',
            animation: 'nvMapShimmer 1.4s linear infinite',
          }}
        >
          <MapPin className="w-5 h-5 text-accent" />
          <span className="text-xs text-muted-foreground">Loading map…</span>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-xs text-destructive text-center">{error}</div>
      )}
    </div>
  );
};

export default MarkerMap;
