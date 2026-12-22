import { useNavigate } from '@/lib/router-compat';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { fetchUserProfile, userProfileQueryKey } from '@/lib/userProfileQuery';

interface UsernameLabelProps {
  username?: string | null;
  /** Shown (muted, no @) when username is missing — usually the user's display_name */
  fallback?: string | null;
  className?: string;
  prefix?: boolean;
  clickable?: boolean;
}

/**
 * Tiny @handle label shown under user avatars across the app.
 * Muted 10px text. Tappable when a username exists — navigates to /u/:username.
 * Prefetches the profile on hover / mousedown so navigation feels instant.
 */
const UsernameLabel = ({ username, fallback, className, prefix = true, clickable = true }: UsernameLabelProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  if (!username) {
    if (!fallback) return null;
    return (
      <span className={cn('block text-[10px] text-muted-foreground/80 italic truncate', className)}>
        by {fallback}
      </span>
    );
  }

  const text = `${prefix ? '@' : ''}${username}`;

  if (!clickable) {
    return <span className={cn('block text-[10px] text-muted-foreground truncate', className)}>{text}</span>;
  }

  const prefetch = () => {
    queryClient.prefetchQuery({
      queryKey: userProfileQueryKey(username),
      queryFn: () => fetchUserProfile(username),
      staleTime: 2 * 60_000,
    });
  };

  return (
    <button
      type="button"
      onMouseEnter={prefetch}
      onTouchStart={prefetch}
      onFocus={prefetch}
      onClick={(e) => {
        e.stopPropagation();
        prefetch();
        navigate(`/u/${username}`);
      }}
      className={cn(
        'block text-[10px] text-muted-foreground hover:text-accent transition-colors truncate text-left',
        className,
      )}
      title={`View @${username}`}
    >
      {text}
    </button>
  );
};

export default UsernameLabel;
