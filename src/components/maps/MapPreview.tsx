import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';

/**
 * Lightweight Google Maps preview with watchdog fallback.
 *
 * Behaviour:
 *  - Renders an embedded Google Map for the given address / "lat,lng" / place name.
 *  - Shows a "Loading map…" skeleton while the iframe is initialising so the
 *    card is never empty.
 *  - Falls back to a branded "Open in Google Maps" card if:
 *      • the Maps Embed API key is missing
 *      • the iframe fails to fire `onLoad` within 5 s (key blocked, referrer
 *        restriction, Embed API not enabled, offline, etc.)
 *      • iframe `onError` fires
 *      • the query is empty / just "," (no real coordinates)
 */
interface MapPreviewProps {
  query: string;
  className?: string;
  height?: number;
  showOpenButton?: boolean;
}

const MapPreview = ({ query, className = '', height = 200, showOpenButton = true }: MapPreviewProps) => {
  const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const timerRef = useRef<number | null>(null);

  const trimmed = (query || '').trim();
  // Treat empty or just-separator queries as failed (e.g. "," from blank lat/lng)
  const isMeaningless = !trimmed || /^[,\s]+$/.test(trimmed);

  const encoded = encodeURIComponent(trimmed);
  const embedUrl = key && !isMeaningless
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${encoded}`
    : null;
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;

  useEffect(() => {
    // Reset whenever query changes
    if (!embedUrl) {
      setStatus('failed');
      return;
    }
    setStatus('loading');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setStatus((s) => (s === 'loading' ? 'failed' : s));
    }, 5000);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [embedUrl]);

  if (!trimmed) return null;

  const showFallback = status === 'failed' || !embedUrl;

  return (
    <div className={`rounded-2xl overflow-hidden border border-border bg-muted ${className}`}>
      {showFallback ? (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-2 text-center px-4"
          style={{ height }}
        >
          <div className="w-12 h-12 rounded-full bg-accent/10 text-accent flex items-center justify-center">
            <MapPin className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-foreground line-clamp-2">{trimmed}</p>
          <p className="text-xs text-accent font-medium">Tap to view on Google Maps</p>
        </a>
      ) : (
        <div className="relative" style={{ height }}>
          {status === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted animate-pulse">
              <MapPin className="w-5 h-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Loading map…</p>
            </div>
          )}
          <iframe
            key={embedUrl!}
            title="Map preview"
            src={embedUrl!}
            width="100%"
            height={height}
            style={{ border: 0, display: 'block' }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('failed')}
          />
        </div>
      )}
      {showOpenButton && (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-accent hover:bg-accent/5 border-t border-border"
        >
          <Navigation className="w-3.5 h-3.5" /> Open in Google Maps
        </a>
      )}
    </div>
  );
};

export default MapPreview;
