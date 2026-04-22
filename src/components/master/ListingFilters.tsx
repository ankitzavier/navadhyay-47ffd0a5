import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export type PostedBy = 'all' | 'student' | 'admin';

interface Props {
  name: string;
  pin: string;
  city: string;
  postedBy?: PostedBy;
  onChange: (next: { name: string; pin: string; city: string; postedBy?: PostedBy }) => void;
  /** Hide the Posted-by chip when the list is single-source (e.g. coaching libraries). */
  hidePostedBy?: boolean;
}

const POSTED_BY: { key: PostedBy; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'student', label: 'Student' },
  { key: 'admin', label: 'Admin' },
];

/** Reusable Name + Pin + City + Posted-by filter strip for master-admin lists. */
export const ListingFilters = ({ name, pin, city, postedBy = 'all', onChange, hidePostedBy }: Props) => {
  const hasAny = name || pin || city || (postedBy && postedBy !== 'all');
  return (
    <div className="flex gap-2 flex-wrap items-center">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          placeholder="Name…"
          value={name}
          onChange={(e) => onChange({ name: e.target.value, pin, city, postedBy })}
          className="h-8 text-xs pl-8 w-44"
        />
      </div>
      <Input
        placeholder="Pin code"
        value={pin}
        maxLength={6}
        onChange={(e) => onChange({ name, pin: e.target.value.replace(/\D/g, ''), city, postedBy })}
        className="h-8 text-xs w-28"
      />
      <Input
        placeholder="City"
        value={city}
        onChange={(e) => onChange({ name, pin, city: e.target.value, postedBy })}
        className="h-8 text-xs w-32"
      />
      {!hidePostedBy && (
        <div className="inline-flex bg-muted rounded-full p-0.5">
          {POSTED_BY.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onChange({ name, pin, city, postedBy: p.key })}
              className={`px-2.5 h-7 text-[11px] rounded-full transition-colors ${
                postedBy === p.key
                  ? 'bg-background text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      {hasAny && (
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-8"
          onClick={() => onChange({ name: '', pin: '', city: '', postedBy: 'all' })}
        >
          Clear
        </Button>
      )}
    </div>
  );
};
