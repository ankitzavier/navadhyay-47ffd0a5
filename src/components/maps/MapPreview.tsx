import { useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';

/**
 * Lightweight Google Maps preview.
 *
 * What this should show:
 *  - An embedded Google Map centred on the given address / place / "lat,lng".
 *  - A footer button that opens the same place in the full Google Maps app
 *    (so users can get turn-by-turn directions).
 *
 * Fallback behaviour (so the card never disappears silently):
 *  - If the Maps Embed API key is missing OR the iframe fails to load
 *    (Embed API not enabled, referrer restriction, offline, etc.) we render a
 *    branded placeholder with the address and an "Open in Google Maps" link.
 */
interface MapPreviewProps {
  query: string; // address / "lat,lng" / place name
  className?: string;
  height?: number;
  showOpenButton?: boolean;
}

const MapPreview = ({ query, className = '', height = 200, showOpenButton = true }: MapPreviewProps) => {
  const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const [failed, setFailed] = useState(false);
  const trimmed = (query || '').trim();
  if (!trimmed) return null;

  const encoded = encodeURIComponent(trimmed);
  const embedUrl = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${encoded}`
    : null;
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  const showFallback = !embedUrl || failed;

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
        <iframe
          title="Map preview"
          src={embedUrl!}
          width="100%"
          height={height}
          style={{ border: 0, display: 'block' }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          onError={() => setFailed(true)}
        />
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
