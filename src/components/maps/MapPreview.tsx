import { Navigation } from 'lucide-react';

/**
 * Lightweight Google Maps preview using the Embed API iframe.
 * No JS loading required — uses the Lovable-managed referrer-restricted browser key.
 */
interface MapPreviewProps {
  query: string; // address / "lat,lng" / place name
  className?: string;
  height?: number;
  showOpenButton?: boolean;
}

const MapPreview = ({ query, className = '', height = 200, showOpenButton = true }: MapPreviewProps) => {
  const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const trimmed = (query || '').trim();
  if (!trimmed) return null;

  const encoded = encodeURIComponent(trimmed);
  const embedUrl = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${encoded}`
    : null;
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;

  return (
    <div className={`rounded-2xl overflow-hidden border border-border bg-muted ${className}`}>
      {embedUrl ? (
        <iframe
          title="Map preview"
          src={embedUrl}
          width="100%"
          height={height}
          style={{ border: 0, display: 'block' }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      ) : (
        <div className="p-4 text-xs text-muted-foreground">Map preview unavailable.</div>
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
