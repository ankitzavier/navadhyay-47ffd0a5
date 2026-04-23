import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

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
 * If no username and a fallback is provided, renders the fallback as muted text
 * (non-clickable) so cards always show *who* posted them.
 */
const UsernameLabel = ({ username, fallback, className, prefix = true, clickable = true }: UsernameLabelProps) => {
  const navigate = useNavigate();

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

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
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
