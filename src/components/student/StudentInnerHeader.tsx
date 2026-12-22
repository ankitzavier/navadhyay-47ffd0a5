import { ReactNode } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StudentInnerHeaderProps {
  title?: string;
  /** Custom back handler. Defaults to navigate(-1). */
  onBack?: () => void;
  /** Right-aligned actions (icon buttons, etc). */
  children?: ReactNode;
}

/**
 * Slim, consistent header for every student inner page.
 * Pairs with StudentBottomNav being hidden (those pages aren't in
 * STUDENT_PRIMARY_TABS) for a focused, app-like feel.
 */
const StudentInnerHeader = ({ title, onBack, children }: StudentInnerHeaderProps) => {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-40 h-12 flex items-center gap-1 px-2 bg-background/95 backdrop-blur-lg border-b border-border">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => (onBack ? onBack() : navigate(-1))}
        aria-label="Back"
        className="shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
      </Button>
      {title && (
        <h1 className="text-base font-semibold text-foreground truncate flex-1">{title}</h1>
      )}
      {children && <div className="ml-auto flex items-center gap-1">{children}</div>}
    </header>
  );
};

export default StudentInnerHeader;
