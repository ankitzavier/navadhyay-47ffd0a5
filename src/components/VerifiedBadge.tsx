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
      <BadgeCheck
        className={cn('w-3.5 h-3.5 text-accent fill-accent/20', className)}
        aria-label="Verified"
      />
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[10px] font-semibold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full',
        className,
      )}
    >
      <BadgeCheck className="w-2.5 h-2.5" /> Verified
    </span>
  );
};

export default VerifiedBadge;
