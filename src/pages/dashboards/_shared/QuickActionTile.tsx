import { Button } from '@/components/ui/button';
import { ComponentType } from 'react';
import { useNavigate } from '@/lib/router-compat';

interface Props {
  vector: ComponentType<{ size?: number; className?: string }>;
  label: string;
  to: string;
  tint?: string;
}

const QuickActionTile = ({ vector: Vec, label, to, tint = 'text-accent' }: Props) => {
  const navigate = useNavigate();
  return (
    <Button
      variant="outline"
      className="h-20 md:h-24 flex-col gap-2 border-0 shadow-xs bg-card hover:shadow-md transition-shadow"
      onClick={() => navigate(to)}
    >
      <span className={tint}>
        <Vec size={24} />
      </span>
      <span className="text-xs text-center leading-tight">{label}</span>
    </Button>
  );
};

export default QuickActionTile;
