import { useEffect } from 'react';
import { useLocation } from '@/lib/router-compat';

/**
 * Save & restore window scroll position per route key in sessionStorage.
 * Useful for feeds (Explore, Listings) so that tapping into a detail
 * and coming back keeps the user where they were.
 *
 * Pass `ready` (e.g. `!loading && items.length > 0`) to defer restore
 * until content has rendered.
 */
export function useScrollRestoration(key?: string, ready: boolean = true) {
  const location = useLocation();
  const storageKey = `scroll:${key || location.pathname}`;

  // Restore once when content is ready
  useEffect(() => {
    if (!ready) return;
    const saved = sessionStorage.getItem(storageKey);
    if (saved) {
      const y = parseInt(saved, 10);
      if (!Number.isNaN(y)) {
        // Defer to next paint so layout is settled
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, storageKey]);

  // Save on scroll (throttled with rAF) + on unmount
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        sessionStorage.setItem(storageKey, String(window.scrollY));
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      sessionStorage.setItem(storageKey, String(window.scrollY));
    };
  }, [storageKey]);
}
