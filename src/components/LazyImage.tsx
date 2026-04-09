import { useState } from 'react';
import { cn } from '@/lib/utils';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackClassName?: string;
}

const LazyImage = ({ className, fallbackClassName, src, alt, ...props }: LazyImageProps) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className={cn('bg-muted animate-pulse rounded-xl', fallbackClassName || className)} />
    );
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {/* Blur placeholder */}
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br from-muted to-muted-foreground/10 transition-opacity duration-500',
          loaded ? 'opacity-0' : 'opacity-100'
        )}
      />
      <img
        src={src}
        alt={alt || ''}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-500',
          loaded ? 'opacity-100' : 'opacity-0'
        )}
        {...props}
      />
    </div>
  );
};

export default LazyImage;
