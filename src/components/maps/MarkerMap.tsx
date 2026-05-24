import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  emoji?: string;
}

interface MarkerMapProps {
  markers: MapMarkerItem[];
  onMarkerClick?: (id: string) => void;
  height?: number | string;
  className?: string;
  fitToMarkers?: boolean;
  center?: { lat: number; lng: number };
}

let mapsLoaderPromise: Promise<typeof google> | null = null;
function loadGoogleMaps(): Promise<typeof google> {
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

const MarkerMap = ({ markers, onMarkerClick, height = 480, className = '', fitToMarkers = true, center }: MarkerMapProps) => {
  const divRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerObjs = useRef<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // (re)render markers when list changes
  useEffect(() => {
    const google = (window as any).google;
    if (!google?.maps || !mapRef.current) return;
    // clear existing
    markerObjs.current.forEach((m) => m.setMap(null));
    markerObjs.current = [];
    if (markers.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    markers.forEach((m) => {
      const marker = new google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map: mapRef.current,
        title: m.title || '',
        label: m.emoji ? { text: m.emoji, fontSize: '18px' } : undefined,
      });
      marker.addListener('click', () => onMarkerClick?.(m.id));
      markerObjs.current.push(marker);
      bounds.extend({ lat: m.lat, lng: m.lng });
    });
    if (fitToMarkers && markers.length > 0) {
      if (markers.length === 1) {
        mapRef.current.setCenter({ lat: markers[0].lat, lng: markers[0].lng });
        mapRef.current.setZoom(15);
      } else {
        mapRef.current.fitBounds(bounds, 60);
      }
    }
  }, [markers, fitToMarkers, onMarkerClick]);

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
