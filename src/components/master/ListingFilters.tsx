import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

interface Props {
  name: string;
  pin: string;
  city: string;
  onChange: (next: { name: string; pin: string; city: string }) => void;
}

/** Reusable Name + Pin + City filter strip for master-admin lists. */
export const ListingFilters = ({ name, pin, city, onChange }: Props) => {
  const hasAny = name || pin || city;
  return (
    <div className="flex gap-2 flex-wrap items-center">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          placeholder="Name…"
          value={name}
          onChange={(e) => onChange({ name: e.target.value, pin, city })}
          className="h-8 text-xs pl-8 w-44"
        />
      </div>
      <Input
        placeholder="Pin code"
        value={pin}
        maxLength={6}
        onChange={(e) => onChange({ name, pin: e.target.value.replace(/\D/g, ''), city })}
        className="h-8 text-xs w-28"
      />
      <Input
        placeholder="City"
        value={city}
        onChange={(e) => onChange({ name, pin, city: e.target.value })}
        className="h-8 text-xs w-32"
      />
      {hasAny && (
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-8"
          onClick={() => onChange({ name: '', pin: '', city: '' })}
        >
          Clear
        </Button>
      )}
    </div>
  );
};
