import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus, X, IndianRupee } from 'lucide-react';
import { Facility, PRESET_FACILITIES } from '@/lib/facilities';

interface Props {
  value: Facility[];
  onChange: (next: Facility[]) => void;
}

export const FacilitiesEditor = ({ value, onChange }: Props) => {
  const [customName, setCustomName] = useState('');

  const addFacility = (name: string) => {
    if (!name.trim()) return;
    if (value.some(v => v.name.toLowerCase() === name.toLowerCase())) return;
    onChange([...value, { name: name.trim(), qty: 1, price: 0 }]);
  };

  const updateAt = (idx: number, patch: Partial<Facility>) => {
    onChange(value.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeAt = (idx: number) => onChange(value.filter((_, i) => i !== idx));

  const usedNames = new Set(value.map(v => v.name.toLowerCase()));

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs">Quick add</Label>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {PRESET_FACILITIES.map((p) => {
            const used = usedNames.has(p.toLowerCase());
            return (
              <button
                key={p}
                type="button"
                disabled={used}
                onClick={() => addFacility(p)}
                className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                  used
                    ? 'bg-muted text-muted-foreground border-border opacity-50'
                    : 'bg-background text-foreground border-border hover:border-accent hover:bg-accent/5'
                }`}
              >
                {used ? `✓ ${p}` : `+ ${p}`}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          placeholder="Add custom facility (e.g. Reading Lamp)"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addFacility(customName);
              setCustomName('');
            }
          }}
          className="h-10"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => { addFacility(customName); setCustomName(''); }}
          className="h-10 shrink-0"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Added facilities ({value.length})
          </Label>
          {value.map((f, idx) => (
            <div key={idx} className="flex items-center gap-2 p-2 rounded-lg border border-border bg-muted/30">
              <div className="flex-1 text-sm font-medium truncate">{f.name}</div>
              <Input
                type="number"
                placeholder="Qty"
                value={f.qty || ''}
                onChange={(e) => updateAt(idx, { qty: parseInt(e.target.value) || 0 })}
                className="h-9 w-16 text-xs"
                min={0}
              />
              <div className="relative w-24">
                <IndianRupee className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <Input
                  type="number"
                  placeholder="Price"
                  value={f.price || ''}
                  onChange={(e) => updateAt(idx, { price: parseFloat(e.target.value) || 0 })}
                  className="h-9 pl-6 text-xs"
                  min={0}
                />
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="w-8 h-8 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center"
                aria-label="Remove"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {value.length === 0 && (
        <p className="text-xs text-muted-foreground text-center py-3 border border-dashed border-border rounded-lg">
          Tap a chip above or add a custom facility
        </p>
      )}
    </div>
  );
};

export default FacilitiesEditor;
