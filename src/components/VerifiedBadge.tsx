import { BadgeCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VerifiedBadgeProps {
  verified?: boolean | null;
  className?: string;
  /** When true, renders just the icon (no "Verified" text). */
  iconOnly?: boolean;
}

/**
 * Trust badge shown next to admin/library/listing names whenever the underlying
 * profile or library is verified. Single source of truth for the ⭐ tag.
 */
const VerifiedBadge = ({ verified, className, iconOnly = false }: VerifiedBadgeProps) => {
  if (!verified) return null;
  if (iconOnly) {
    return (
      <span title="Verified by Navadhyay" className="inline-flex">
        <BadgeCheck
          className={cn('w-3.5 h-3.5 text-sky-500 fill-sky-400/30', className)}
          aria-label="Verified by Navadhyay"
        />
      </span>
    );
  }
  return (
    <span
      title="Verified by Navadhyay"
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
