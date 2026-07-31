import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Trash2, HardDrive, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  listOfflineLocations, removeOfflineLocation, estimateLocationBytes,
  estimateOfflineStorage, clearAllOfflineData, clearGeocodeCaches, formatBytes,
} from '@/lib/mapCache';

interface Props {
  /** Called after any change so the parent can re-sync its own counters. */
  onChange?: () => void;
}

const OfflineDataManager = ({ onChange }: Props) => {
  const [items, setItems] = useState(() => listOfflineLocations());
  const [storage, setStorage] = useState(() => estimateOfflineStorage());
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const sync = () => {
    setItems(listOfflineLocations());
    setStorage(estimateOfflineStorage());
    onChange?.();
  };

  const removeOne = (id: string, name: string) => {
    const freed = estimateLocationBytes(id);
    setRemovingId(id);
    setTimeout(() => {
      removeOfflineLocation(id);
      setRemovingId(null);
      sync();
      toast.success(`Removed ${name}`, { description: `Freed ≈ ${formatBytes(freed)}` });
    }, 180);
  };

  const clearGeocode = () => {
    const freed = clearGeocodeCaches();
    sync();
    toast.success('Search cache cleared', { description: `Freed ≈ ${formatBytes(freed)}` });
  };

  const clearEverything = () => {
    const freed = clearAllOfflineData();
    setConfirmAll(false);
    sync();
    toast.success('All offline data cleared', { description: `Freed ≈ ${formatBytes(freed)}` });
  };

  const empty = items.length === 0 && storage.bytes === 0;

  return (
    <div className="mt-3 pt-3 border-t border-border/60">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <HardDrive className="w-3 h-3" /> Offline data
        </p>
        <span className="text-[10px] font-mono text-muted-foreground">≈ {storage.label}</span>
      </div>

      {empty ? (
        <p className="text-[11px] text-muted-foreground">Nothing saved on this device yet.</p>
      ) : (
        <>
          <motion.ul
            className="space-y-1"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.04 } } }}
          >
            <AnimatePresence initial={false}>
              {items.map((loc) => (
                <motion.li
                  key={loc.id}
                  layout
                  variants={{
                    hidden: { opacity: 0, y: 4 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
                  }}
                  exit={{ opacity: 0, x: -8, height: 0, transition: { duration: 0.18 } }}
                  className="flex items-center gap-2 text-[11px] text-foreground/80 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors"
                >
                  <MapPin className="w-3 h-3 text-accent shrink-0" />
                  <span className="truncate flex-1">{loc.name}</span>
                  <span className="text-muted-foreground text-[10px] font-mono shrink-0">
                    {formatBytes(estimateLocationBytes(loc.id))}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${loc.name} from offline data`}
                    onClick={() => removeOne(loc.id, loc.name)}
                    className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    {removingId === loc.id
                      ? <Loader2 className="w-3 h-3 animate-spin" />
                      : <Trash2 className="w-3 h-3" />}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>

          <div className="flex flex-wrap gap-2 mt-2.5">
            <Button type="button" size="sm" variant="outline" className="h-7 text-[11px] px-2.5" onClick={clearGeocode}>
              Clear search cache
              <span className="ml-1 font-mono text-muted-foreground">
                {formatBytes(storage.breakdown.forward + storage.breakdown.reverse)}
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-[11px] px-2.5 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => setConfirmAll(true)}
            >
              <Trash2 className="w-3 h-3 mr-1" /> Clear all ({storage.label})
            </Button>
          </div>
        </>
      )}

      <AlertDialog open={confirmAll} onOpenChange={setConfirmAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all offline data?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {items.length} saved location{items.length === 1 ? '' : 's'} and every cached
              address lookup on this device, freeing about {storage.label}. Maps will need a network
              connection again until you save them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={clearEverything}>Clear everything</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OfflineDataManager;
