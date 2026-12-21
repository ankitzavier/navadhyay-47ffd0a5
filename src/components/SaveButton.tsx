import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsSaved, useToggleSave, type SavedItemType } from '@/hooks/useSavedItems';
import { cn } from '@/lib/utils';

interface Props {
  type: SavedItemType;
  id: string;
  variant?: 'icon' | 'full';
  className?: string;
}

const SaveButton = ({ type, id, variant = 'icon', className }: Props) => {
  const saved = useIsSaved(type, id);
  const toggle = useToggleSave();
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    toggle.mutate({ itemType: type, itemId: id, currentlySaved: saved });
  };
  if (variant === 'full') {
    return (
      <Button onClick={onClick} variant={saved ? 'default' : 'outline'} size="sm" className={cn('gap-1.5', className)}>
        <Bookmark className={cn('w-4 h-4', saved && 'fill-current')} />
        {saved ? 'Saved' : 'Save'}
      </Button>
    );
  }
  return (
    <button
      onClick={onClick}
      aria-label={saved ? 'Remove from saves' : 'Save'}
      className={cn(
        'w-9 h-9 rounded-full flex items-center justify-center transition-all',
        saved ? 'bg-accent text-accent-foreground' : 'bg-background/80 backdrop-blur-sm text-foreground hover:bg-accent/10',
        className
      )}
    >
      <Bookmark className={cn('w-4 h-4', saved && 'fill-current')} />
    </button>
  );
};

export default SaveButton;
