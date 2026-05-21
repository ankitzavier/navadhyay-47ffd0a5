import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackClassName?: string;
  imgClassName?: string;
}

const LazyImage = ({ className, fallbackClassName, imgClassName, src, alt, sizes, loading, decoding, ...props }: LazyImageProps) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setError(false);
  }, [src]);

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
        loading={loading ?? 'lazy'}
        decoding={decoding ?? 'async'}
        sizes={sizes}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-500 will-change-auto',
          loaded ? 'opacity-100' : 'opacity-0'
        , imgClassName)}
        {...props}
      />
    </div>
  );
};

export default LazyImage;
