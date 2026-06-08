import { BadgeCheck, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VerifiedBadgeProps {
  verified?: boolean | null;
  /**
   * Who verified / curated this item:
   *  - 'master' → hand-added by Master Admin (YELLOW star, highest trust)
   *  - 'user'   → registered by a real user and later verified (BLUE badge)
   * Defaults to 'user'.
   */
  source?: 'master' | 'user';
  /** Shortcut: same as source='master'. Wins over `source` if both set. */
  addedByMaster?: boolean | null;
  className?: string;
  /** When true, renders just the icon (no "Verified" text). */
  iconOnly?: boolean;
}

const VerifiedBadge = ({
  verified,
  source = 'user',
  addedByMaster,
  className,
  iconOnly = false,
}: VerifiedBadgeProps) => {
  if (!verified && !addedByMaster) return null;
  const isMaster = !!addedByMaster || source === 'master';
  const tooltip = isMaster ? 'Curated by Navadhyay' : 'Verified by Navadhyay';

  if (iconOnly) {
    return (
      <span title={tooltip} className="inline-flex">
        {isMaster ? (
          <Star
            className={cn('w-3.5 h-3.5 text-amber-500 fill-amber-400', className)}
            aria-label={tooltip}
          />
        ) : (
          <BadgeCheck
            className={cn('w-3.5 h-3.5 text-sky-500 fill-sky-400/30', className)}
            aria-label={tooltip}
          />
        )}
      </span>
    );
  }

  if (isMaster) {
    return (
      <span
        title={tooltip}
        className={cn(
          'inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full',
          className,
        )}
      >
        <Star className="w-2.5 h-2.5 fill-amber-400" /> Curated
      </span>
    );
  }

  return (
    <span
      title={tooltip}
      className={cn(
        'inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded-full',
        className,
      )}
    >
      <BadgeCheck className="w-2.5 h-2.5 fill-sky-400/30" /> Verified
    </span>
  );
};

export default VerifiedBadge;
