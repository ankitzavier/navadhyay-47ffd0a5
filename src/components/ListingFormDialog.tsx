import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { ListingPickerType } from './ListingTypePicker';

const FACILITIES_BY_TYPE: Record<string, string[]> = {
  library: ['AC', 'WiFi', 'Drinking Water', 'CCTV', 'Locker', 'Reading Light', 'Quiet Zone'],
  pg: ['WiFi', 'AC', 'Mess', 'Laundry', 'Parking', 'Hot Water', '24/7 Security', 'Power Backup'],
  hostel: ['WiFi', 'AC', 'Mess', 'Laundry', 'Parking', 'Hot Water', '24/7 Security', 'Common Room'],
  school: ['Smart Class', 'Library', 'Sports', 'Transport', 'Lab', 'Hostel'],
  staff: ['Online', 'Home Tuition', 'Group Class', 'Demo Available', 'Experienced'],
};

const TITLE_LABEL: Record<string, string> = {
  library: 'Library Name',
  pg: 'PG Name',
  hostel: 'Hostel Name',
  school: 'School Name',
  staff: 'Teacher / Staff Name',
  notes_books: 'Book / Notes Title',
  room_rent: 'Room Listing Title',
  coaching: 'Coaching Name',
};

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  type: ListingPickerType | null;
  onCreated?: () => void;
}

export const ListingFormDialog = ({ open, onOpenChange, type, onCreated }: Props) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', about: '', address: '', pin_code: '', city: '', area: '',
    price: '', contact: '', facilities: [] as string[],
  });

  useEffect(() => {
    if (open) {
      setForm({ title: '', description: '', about: '', address: '', pin_code: '', city: '', area: '', price: '', contact: '', facilities: [] });
    }
  }, [open, type]);

  if (!type) return null;

  const facilityOptions = FACILITIES_BY_TYPE[type] || [];

  const toggleFacility = (f: string) => {
    setForm(prev => ({
      ...prev,
      facilities: prev.facilities.includes(f) ? prev.facilities.filter(x => x !== f) : [...prev.facilities, f],
    }));
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.title.trim()) return toast.error('Name is required');
    setSaving(true);
    const fullDescription = [form.description, form.about ? `\n\nAbout:\n${form.about}` : ''].filter(Boolean).join('');
    const { error } = await supabase.from('listings').insert({
      user_id: user.id,
      type,
      title: form.title.trim(),
      description: fullDescription || null,
      address: form.address || null,
      pin_code: form.pin_code || null,
      city: form.city || null,
      area: form.area || null,
      price: form.price ? parseFloat(form.price) : null,
      contact: form.contact || null,
      facilities: form.facilities.length ? form.facilities : null,
    } as any);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success('Listing created');
    onOpenChange(false);
    onCreated?.();
    return undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New {type === 'staff' ? 'Teacher' : type.charAt(0).toUpperCase() + type.slice(1)} Listing</DialogTitle>
          <DialogDescription>Fill in the details below.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div>
            <Label>{TITLE_LABEL[type]} *</Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label>Short Description</Label>
            <Input placeholder="One-line tagline" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="mt-1" />
          </div>
          {facilityOptions.length > 0 && (
            <div>
              <Label>Facilities</Label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {facilityOptions.map(f => (
                  <Badge key={f} variant={form.facilities.includes(f) ? 'default' : 'outline'}
                    className="cursor-pointer text-[11px]" onClick={() => toggleFacility(f)}>
                    {f}{form.facilities.includes(f) && <X className="w-3 h-3 ml-1" />}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          <div>
            <Label>About</Label>
            <Textarea placeholder="Tell more about this place / person..." value={form.about}
              onChange={e => setForm({ ...form, about: e.target.value })} className="mt-1 min-h-[80px]" />
          </div>
          <div>
            <Label>Full Address</Label>
            <Textarea placeholder="House no, street, landmark..." value={form.address}
              onChange={e => setForm({ ...form, address: e.target.value })} className="mt-1 min-h-[60px]" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label className="text-xs">Pin Code</Label><Input maxLength={6} value={form.pin_code} onChange={e => setForm({ ...form, pin_code: e.target.value })} className="mt-1" /></div>
            <div><Label className="text-xs">City</Label><Input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="mt-1" /></div>
            <div><Label className="text-xs">Area</Label><Input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="mt-1" /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">Price (₹)</Label><Input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="mt-1" /></div>
            <div><Label className="text-xs">Contact</Label><Input value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} className="mt-1" /></div>
          </div>
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Listing'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
