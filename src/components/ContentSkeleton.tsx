import { cn } from '@/lib/utils';

/**
 * Content-aware skeletons inspired by YouTube / LinkedIn / Instagram.
 * Use instead of generic spinners for a polished perceived-loading experience.
 */

const Shimmer = ({ className }: { className?: string }) => (
  <div className={cn('animate-pulse rounded-md bg-muted', className)} />
);

/** LinkedIn-style feed card: avatar + meta + 2 lines + image block */
export const FeedCardSkeleton = () => (
  <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
    <div className="flex items-center gap-3">
      <Shimmer className="h-10 w-10 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Shimmer className="h-3 w-32" />
        <Shimmer className="h-2.5 w-20" />
      </div>
    </div>
    <div className="space-y-2">
      <Shimmer className="h-3 w-full" />
      <Shimmer className="h-3 w-4/5" />
    </div>
    <Shimmer className="h-40 w-full rounded-xl" />
    <div className="flex gap-4 pt-1">
      <Shimmer className="h-3 w-12" />
      <Shimmer className="h-3 w-12" />
      <Shimmer className="h-3 w-12" />
    </div>
  </div>
);

/** YouTube-style media tile: thumbnail + title + meta */
export const MediaTileSkeleton = () => (
  <div className="space-y-2">
    <Shimmer className="aspect-video w-full rounded-xl" />
    <div className="flex gap-2 px-1">
      <Shimmer className="h-8 w-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Shimmer className="h-3 w-full" />
        <Shimmer className="h-2.5 w-2/3" />
      </div>
    </div>
  </div>
);

/** Instagram-style horizontal avatar row */
export const AvatarRowSkeleton = () => (
  <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
    <Shimmer className="h-12 w-12 rounded-full shrink-0" />
    <div className="flex-1 space-y-1.5">
      <Shimmer className="h-3 w-28" />
      <Shimmer className="h-2.5 w-20" />
    </div>
    <Shimmer className="h-8 w-16 rounded-lg" />
  </div>
);

/** List of feed cards */
export const FeedSkeletonList = ({ count = 3 }: { count?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, i) => <FeedCardSkeleton key={i} />)}
  </div>
);

/** Grid of media tiles (YouTube-grid) */
export const MediaGridSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: count }).map((_, i) => <MediaTileSkeleton key={i} />)}
  </div>
);

/** List of avatar rows (Instagram people / chat list) */
export const AvatarListSkeleton = ({ count = 5 }: { count?: number }) => (
  <div className="space-y-2">
    {Array.from({ length: count }).map((_, i) => <AvatarRowSkeleton key={i} />)}
  </div>
);
