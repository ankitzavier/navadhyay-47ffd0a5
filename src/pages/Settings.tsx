import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '@/hooks/useLibrary';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminLayout from '@/components/AdminLayout';
import { Loader2, Save, ArrowLeft, Plus, Trash2, ImagePlus, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

interface Shift {
  name: string;
  start: string;
  end: string;
}

const Settings = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', total_seats: 0, pricing_model: 'monthly', hourly_rate: 0, monthly_rate: 0, opening_time: '06:00', closing_time: '22:00', google_maps_link: '', business_type: 'library' });
  const [shifts, setShifts] = useState<Shift[]>([]);

  useEffect(() => {
    if (library) {
      setForm({
        name: library.name, address: library.address || '', total_seats: library.total_seats,
        pricing_model: library.pricing_model, hourly_rate: Number(library.hourly_rate) || 0,
        monthly_rate: Number(library.monthly_rate) || 0, opening_time: library.opening_time || '06:00',
        closing_time: library.closing_time || '22:00', google_maps_link: library.google_maps_link || '',
        business_type: library.business_type || 'library',
      });
      const libShifts = (library as any).shifts;
      if (Array.isArray(libShifts) && libShifts.length > 0) {
        setShifts(libShifts);
      }
    }
  }, [library]);

  const handleLogoUpload = async () => {
    if (!logoFile || !library) return;
    setLogoUploading(true);
    try {
      const ext = logoFile.name.split('.').pop();
      const path = `logos/${library.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('library-images').upload(path, logoFile);
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('library-images').getPublicUrl(path);
      await supabase.from('libraries').update({ logo_url: urlData.publicUrl } as any).eq('id', library.id);
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      toast.success('Logo uploaded!');
      setLogoFile(null);
    } catch (err: any) { toast.error(err.message); }
    setLogoUploading(false);
  };

  const addShift = () => {
    const label = form.business_type === 'coaching' ? `Batch ${shifts.length + 1}` : `Shift ${shifts.length + 1}`;
    setShifts([...shifts, { name: label, start: '06:00', end: '14:00' }]);
  };

  const updateShift = (i: number, key: keyof Shift, value: string) => {
    const updated = [...shifts];
    updated[i] = { ...updated[i], [key]: value };
    setShifts(updated);
  };

  const removeShift = (i: number) => setShifts(shifts.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!library) return;
    setLoading(true);
    const { error } = await supabase.from('libraries').update({ ...form, shifts: shifts } as any).eq('id', library.id);
    setLoading(false);
    if (error) { toast.error(error.message); } else { await queryClient.invalidateQueries({ queryKey: ['library'] }); toast.success('Settings saved!'); }
  };

  const currentLogoUrl = (library as any)?.logo_url;
  const shiftLabel = form.business_type === 'coaching' ? 'Batch' : 'Shift';

  return (
    <AdminLayout title="Library Settings">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Settings</h1>
        </div>

        {/* Logo Upload */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <Label className="text-sm font-semibold">Logo</Label>
            <div className="flex items-center gap-4 mt-2">
              {currentLogoUrl ? (
                <img src={currentLogoUrl} alt="Logo" className="w-16 h-16 rounded-xl object-cover border border-border" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center">
                  <ImagePlus className="w-6 h-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1">
                <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-muted file:text-foreground" />
                {logoFile && (
                  <Button size="sm" className="mt-2 gap-1" onClick={handleLogoUpload} disabled={logoUploading}>
                    {logoUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImagePlus className="w-3 h-3" />} Upload
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Settings */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 space-y-4">
            <div>
              <Label>Business Type</Label>
              <Select value={form.business_type} onValueChange={(v) => setForm({ ...form, business_type: v })}>
                <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="library">Library</SelectItem>
                  <SelectItem value="coaching">Coaching Center</SelectItem>
                  <SelectItem value="pg">PG</SelectItem>
                  <SelectItem value="hostel">Hostel</SelectItem>
                  <SelectItem value="school">School</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-11" /></div>
            <div><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 h-11" /></div>
            <div><Label>Total Seats</Label><Input type="number" value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: parseInt(e.target.value) || 0 })} className="mt-1 h-11" /></div>
            <div><Label>Pricing Model</Label><Select value={form.pricing_model} onValueChange={(v) => setForm({ ...form, pricing_model: v })}><SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="hourly">Hourly</SelectItem><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="both">Both</SelectItem></SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Hourly Rate (₹)</Label><Input type="number" value={form.hourly_rate || ''} onChange={(e) => setForm({ ...form, hourly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" /></div>
              <div><Label>Monthly Rate (₹)</Label><Input type="number" value={form.monthly_rate || ''} onChange={(e) => setForm({ ...form, monthly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Opening</Label><Input type="time" value={form.opening_time} onChange={(e) => setForm({ ...form, opening_time: e.target.value })} className="mt-1 h-11" /></div>
              <div><Label>Closing</Label><Input type="time" value={form.closing_time} onChange={(e) => setForm({ ...form, closing_time: e.target.value })} className="mt-1 h-11" /></div>
            </div>
            <div><Label>Google Review Link</Label><Input placeholder="https://g.page/..." value={form.google_maps_link} onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })} className="mt-1 h-11" /></div>
          </CardContent>
        </Card>

        {/* Shifts & Timing */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent" />
                <span className="text-sm font-semibold text-foreground">{shiftLabel}s & Timing</span>
              </div>
              <Button variant="outline" size="sm" className="gap-1 h-8" onClick={addShift}>
                <Plus className="w-3 h-3" /> Add {shiftLabel}
              </Button>
            </div>
            {shifts.length === 0 ? (
              <p className="text-xs text-muted-foreground">No {shiftLabel.toLowerCase()}s configured. Add one to manage timings.</p>
            ) : (
              <div className="space-y-2">
                {shifts.map((shift, i) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/50">
                    <Input value={shift.name} onChange={(e) => updateShift(i, 'name', e.target.value)} className="h-9 flex-1 text-sm" placeholder={`${shiftLabel} name`} />
                    <Input type="time" value={shift.start} onChange={(e) => updateShift(i, 'start', e.target.value)} className="h-9 w-24" />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input type="time" value={shift.end} onChange={(e) => updateShift(i, 'end', e.target.value)} className="h-9 w-24" />
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive" onClick={() => removeShift(i)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Button className="w-full h-12" onClick={handleSave} disabled={loading}>{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save Settings</>}</Button>
      </div>
    </AdminLayout>
  );
};

export default Settings;
