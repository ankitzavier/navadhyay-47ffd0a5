import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Optional illustration — replaces the flat icon with a colourful vector character. */
  art?: string;
}

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction, art }: EmptyStateProps) => (
  <div className="text-center py-16 px-4">
    {art ? (
      <img src={art} alt="" loading="lazy" width={512} height={512} className="w-32 h-32 mx-auto mb-4 object-contain" />
    ) : (
      <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-muted-foreground/40" />
      </div>
    )}
    <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
    <p className="text-sm text-muted-foreground max-w-xs mx-auto">{description}</p>
    {actionLabel && onAction && (
      <Button variant="outline" className="mt-4" onClick={onAction}>{actionLabel}</Button>
    )}
  </div>
);

export default EmptyState;
