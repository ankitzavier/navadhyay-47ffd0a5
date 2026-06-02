import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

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

/** Build a colored SVG drop-pin data URL. */
function pinIcon(color: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='34' height='44' viewBox='0 0 34 44'><defs><filter id='s' x='-20%' y='-20%' width='140%' height='140%'><feDropShadow dx='0' dy='1' stdDeviation='1' flood-opacity='0.35'/></filter></defs><path filter='url(%23s)' d='M17 2C9.27 2 3 8.27 3 16c0 10.5 14 26 14 26s14-15.5 14-26C31 8.27 24.73 2 17 2z' fill='${color}' stroke='white' stroke-width='2'/><circle cx='17' cy='16' r='5.5' fill='white'/></svg>`;
  return `data:image/svg+xml;utf8,${svg.replace(/#/g, '%23')}`;
}

const MarkerMap = ({ markers, onMarkerClick, height = 480, className = '', fitToMarkers = true, center, userLocation, selectedId }: MarkerMapProps) => {
  const divRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerObjs = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const onMarkerClickRef = useRef(onMarkerClick);
  const fittedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Keep latest click handler without re-creating markers each parent render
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
      });
      mapRef.current = map;
      setLoading(false);
    }).catch((e) => { setError(e.message); setLoading(false); });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stable signature so we only refit when the marker SET actually changes
  const markersKey = markers.map((m) => `${m.id}@${m.lat.toFixed(5)},${m.lng.toFixed(5)}`).join('|');

  useEffect(() => {
    const google = (window as any).google;
    if (!google?.maps || !mapRef.current) return;
    markerObjs.current.forEach((m) => m.setMap(null));
    markerObjs.current = [];
    if (markers.length === 0) { fittedRef.current = false; return; }
    const bounds = new google.maps.LatLngBounds();
    markers.forEach((m) => {
      const marker = new google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map: mapRef.current,
        title: m.title || '',
        icon: m.color
          ? { url: pinIcon(m.color), scaledSize: new google.maps.Size(34, 44), anchor: new google.maps.Point(17, 42) }
          : undefined,
        label: !m.color && m.emoji ? { text: m.emoji, fontSize: '18px' } : undefined,
      });
      marker.addListener('click', () => {
        try {
          // Always re-center on every click so different pins always re-pan
          mapRef.current?.panTo({ lat: m.lat, lng: m.lng });
          const z = mapRef.current?.getZoom?.() || 0;
          if (z < 15) mapRef.current?.setZoom(15);
        } catch {}
        onMarkerClickRef.current?.(m.id);
      });
      markerObjs.current.push(marker);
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
  }, [markersKey, fitToMarkers]);

  // User location dot
  useEffect(() => {
    const google = (window as any).google;
    if (!google?.maps || !mapRef.current) return;
    if (userMarkerRef.current) { userMarkerRef.current.setMap(null); userMarkerRef.current = null; }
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
  }, [userLocation]);

  // Pan to externally selected marker (keeps detail panel and map in sync)
  useEffect(() => {
    if (!mapRef.current || !selectedId) return;
    const m = markers.find((x) => x.id === selectedId);
    if (!m) return;
    try {
      mapRef.current.panTo({ lat: m.lat, lng: m.lng });
      const z = mapRef.current.getZoom?.() || 0;
      if (z < 15) mapRef.current.setZoom(15);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, markersKey]);

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-border bg-muted ${className}`}>
      <div ref={divRef} style={{ height, width: '100%' }} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/80">
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-xs text-destructive text-center">{error}</div>
      )}
    </div>
  );
};

export default MarkerMap;
