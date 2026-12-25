import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCachedReverse, setCachedReverse } from '@/lib/mapCache';

interface PinPickerMapProps {
  value?: { lat: number; lng: number } | null;
  onChange: (coords: { lat: number; lng: number }) => void;
  height?: number;
  defaultCenter?: { lat: number; lng: number };
  className?: string;
}

// Loads the Google Maps JS API once, async, with the managed browser key.
let mapsLoaderPromise: Promise<any> | null = null;
function loadGoogleMaps(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).google?.maps) {
    return Promise.resolve((window as any).google);
  }
  if (mapsLoaderPromise) return mapsLoaderPromise;
  const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined;
  const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] as string | undefined;
  if (!key) return Promise.reject(new Error('Google Maps key missing'));

  mapsLoaderPromise = new Promise((resolve, reject) => {
    (window as any).__navInitMap = () => resolve((window as any).google);
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__navInitMap${channel ? `&channel=${channel}` : ''}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error('Failed to load Google Maps'));
    document.head.appendChild(script);
  });
  return mapsLoaderPromise;
}

const DEFAULT_CENTER = { lat: 25.5941, lng: 85.1376 }; // Patna fallback

const PinPickerMap = ({ value, onChange, height = 280, defaultCenter, className = '' }: PinPickerMapProps) => {
  const divRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);

  const reverseGeocode = (lat: number, lng: number) => {
    // Cache hit → paint instantly, skip network entirely.
    const cached = getCachedReverse(lat, lng);
    if (cached) {
      setAddress(cached);
      return;
    }
    const google = (window as any).google;
    if (!google?.maps) return;
    if (!navigator.onLine) return; // stay silent when offline
    if (!geocoderRef.current) geocoderRef.current = new google.maps.Geocoder();
    geocoderRef.current.geocode({ location: { lat, lng } }, (results: any[], status: string) => {
      if (status === 'OK' && results?.[0]) {
        const formatted = results[0].formatted_address as string;
        setAddress(formatted);
        setCachedReverse(lat, lng, formatted);
      }
    });
  };

  useEffect(() => {
    let mounted = true;
    loadGoogleMaps()
      .then((google) => {
        if (!mounted || !divRef.current) return;
        const center = value || defaultCenter || DEFAULT_CENTER;
        const map = new google.maps.Map(divRef.current, {
          center,
          zoom: value ? 16 : 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
        });
        mapRef.current = map;
        const marker = new google.maps.Marker({
          position: center,
          map,
          draggable: true,
          animation: google.maps.Animation.DROP,
        });
        markerRef.current = marker;
        if (!value) {
          // emit default so parent has a value
          onChange({ lat: center.lat, lng: center.lng });
        }
        marker.addListener('dragend', () => {
          const p = marker.getPosition();
          if (p) {
            onChange({ lat: p.lat(), lng: p.lng() });
            reverseGeocode(p.lat(), p.lng());
          }
        });
        map.addListener('click', (e: any) => {
          if (!e.latLng) return;
          marker.setPosition(e.latLng);
          onChange({ lat: e.latLng.lat(), lng: e.latLng.lng() });
          reverseGeocode(e.latLng.lat(), e.latLng.lng());
        });
        if (value) reverseGeocode(value.lat, value.lng);
        setLoading(false);
      })
      .catch((e) => { setError(e.message); setLoading(false); });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external value changes (e.g. "use my location" button)
  useEffect(() => {
    if (!value || !markerRef.current || !mapRef.current) return;
    const pos = { lat: value.lat, lng: value.lng };
    markerRef.current.setPosition(pos);
    mapRef.current.panTo(pos);
  }, [value?.lat, value?.lng]);

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className={`relative rounded-xl overflow-hidden border border-border bg-muted ${className}`}>
      <div ref={divRef} style={{ height, width: '100%' }} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/80">
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-xs text-destructive text-center">{error}</div>
      )}
      {!loading && !error && (
        <>
          <div className="absolute top-2 left-2 bg-background/90 backdrop-blur-sm rounded-md px-2 py-1 text-[10px] text-foreground flex items-center gap-1 shadow-xs">
            <MapPin className="w-3 h-3 text-accent" /> Drag pin or tap map
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="absolute bottom-2 right-2 h-8 gap-1 shadow-md"
            onClick={useMyLocation}
          >
            <Crosshair className="w-3.5 h-3.5" /> Use my location
          </Button>
          {value && (
            <div className="absolute bottom-2 left-2 bg-background/90 backdrop-blur-sm rounded-md px-2 py-1 text-[10px] font-mono text-muted-foreground shadow-xs">
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </div>
          )}
          {address && (
            <div className="absolute top-2 right-2 max-w-[70%] bg-background/95 backdrop-blur-sm rounded-md px-2 py-1 text-[10px] text-foreground shadow-md border border-border animate-in fade-in slide-in-from-top-1 duration-300">
              📍 {address}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PinPickerMap;
