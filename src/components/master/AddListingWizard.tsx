import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Home, Hotel, School, BookOpen, ArrowLeft, ArrowRight, Check, Loader2,
  MapPin, Info, Upload, GraduationCap, Clock, Link2, Plus, Trash2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import MapPreview from '@/components/maps/MapPreview';
import { ImageCropDialog } from '@/components/ImageCropDialog';

export type WizardCategory = 'library' | 'coaching' | 'hostel' | 'pg' | 'school';

const CATEGORIES: { key: WizardCategory; label: string; icon: any; desc: string }[] = [
  { key: 'library', label: 'Library', icon: BookOpen, desc: 'Study library / reading hall' },
  { key: 'coaching', label: 'Coaching', icon: Sparkles, desc: 'JEE / NEET / UPSC / SSC' },
  { key: 'hostel', label: 'Hostel', icon: Hotel, desc: 'Student hostel rooms' },
  { key: 'pg', label: 'PG', icon: Home, desc: 'Paying guest accommodation' },
  { key: 'school', label: 'School', icon: School, desc: 'School or institution' },
];

const SPECIALTIES = ['JEE', 'NEET', 'UPSC', 'SSC', 'Banking', 'CAT', 'Other'];
const CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'Drop', 'UG', 'PG'];
const STREAMS = ['Science', 'Commerce', 'Arts', 'Engineering', 'Medical', 'Other'];

interface Batch {
  batch_name: string;
  start_time: string;
  end_time: string;
  fee: string;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultCategory?: WizardCategory;
  onCreated?: () => void;
}

export const AddListingWizard = ({ open, onOpenChange, defaultCategory, onCreated }: Props) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState<WizardCategory>(defaultCategory || 'coaching');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    name: '', specialty: '', description: '', logo_url: '',
    classes: [] as string[], streams: [] as string[], other_course: '',
    address: '', pin_code: '', city: '', area: '',
    monthly_rate: '', total_seats: '20',
    open_time: '09:00', close_time: '20:00', is_active: true,
    google_maps_link: '', google_review_link: '', website: '', contact_phone: '',
  });

  useEffect(() => {
    if (open) {
      setStep(1);
      setCategory(defaultCategory || 'coaching');
      setBatches([]);
      setForm({
        name: '', specialty: '', description: '', logo_url: '',
        classes: [], streams: [], other_course: '',
        address: '', pin_code: '', city: '', area: '',
        monthly_rate: '', total_seats: '20',
        open_time: '09:00', close_time: '20:00', is_active: true,
        google_maps_link: '', google_review_link: '', website: '', contact_phone: '',
      });
    }
  }, [open, defaultCategory]);

  // Library/Coaching/School all save to `libraries` table (get full schedule + classes/streams form)
  // Only Coaching and School get the Class & Course step. Plain Library has no classes.
  const isCoaching = category === 'coaching' || category === 'school';

  const handleLogoUpload = async (blob: Blob, ext = 'png') => {
    if (!user) return;
    setUploading(true);
    try {
      const path = `coaching-logos/${user.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('library-images').upload(path, blob, { upsert: true, contentType: blob.type || 'image/png' });
      if (error) throw error;
      const { data } = supabase.storage.from('library-images').getPublicUrl(path);
      setForm((f) => ({ ...f, logo_url: data.publicUrl }));
      toast.success('Logo uploaded');
    } catch (e: any) {
      toast.error(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const toggleChip = (key: 'classes' | 'streams', value: string) => {
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));
  };

  // Coaching/School get 5 steps; Hostel/PG get 4 (skip Class & Course)
  const stepLabels = isCoaching
    ? ['Category', 'Identity', 'Class & Course', 'Pricing & Schedule', 'Links & Map']
    : ['Category', 'Identity', 'Pricing & Schedule', 'Links & Map'];
  const totalSteps = stepLabels.length;

  // Helper: which logical screen is `step` showing for the current category
  type Screen = 'category' | 'identity' | 'classes' | 'pricing' | 'links';
  const screenAt = (s: number): Screen => {
    if (isCoaching) return (['category','identity','classes','pricing','links'] as Screen[])[s - 1];
    return (['category','identity','pricing','links'] as Screen[])[s - 1];
  };
  const currentScreen = screenAt(step);

  const next = () => {
    if (currentScreen === 'identity' && !form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    if (currentScreen === 'links' && form.pin_code && !/^\d{6}$/.test(form.pin_code)) {
      toast.error('Pin code must be 6 digits');
      return;
    }
    setStep((s) => Math.min(totalSteps, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const addBatch = () => setBatches((b) => [...b, { batch_name: '', start_time: '06:00', end_time: '09:00', fee: '' }]);
  const updateBatch = (i: number, patch: Partial<Batch>) =>
    setBatches((b) => b.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  const removeBatch = (i: number) => setBatches((b) => b.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!user) return;
    if (!form.name.trim()) return toast.error('Name is required');
    setSaving(true);

    const composedAddress = [form.address, form.area, form.city, form.pin_code].filter(Boolean).join(', ');
    const desc = [
      form.specialty ? `Specialty: ${form.specialty}` : '',
      form.other_course ? `Course: ${form.other_course}` : '',
      form.description,
    ].filter(Boolean).join('\n');

    const cleanBatches = batches
      .filter((b) => b.batch_name.trim())
      .map((b) => ({
        batch_name: b.batch_name.trim(),
        start_time: b.start_time,
        end_time: b.end_time,
        fee: parseFloat(b.fee) || 0,
      }));

    // Library / Coaching / School all live in the `libraries` table.
    // Hostel & PG go into `listings`.
    const useLibrariesTable = isCoaching || category === 'library';

    if (useLibrariesTable) {
      const { error } = await supabase.from('libraries').insert({
        admin_id: user.id,
        name: form.name.trim(),
        business_type: category,
        description: desc || null,
        address: composedAddress || null,
        city: form.city || null,
        area: form.area || null,
        pin_code: form.pin_code || null,
        monthly_rate: parseFloat(form.monthly_rate) || 0,
        total_seats: parseInt(form.total_seats) || 20,
        pricing_model: 'monthly',
        google_maps_link: form.google_maps_link || null,
        google_review_link: form.google_review_link || null,
        website: form.website || null,
        contact_phone: form.contact_phone || null,
        approval_status: 'approved',
        logo_url: form.logo_url || null,
        classes: isCoaching && form.classes.length ? form.classes : null,
        streams: isCoaching && form.streams.length ? form.streams : null,
        open_time: form.open_time || null,
        close_time: form.close_time || null,
        is_active: form.is_active,
        batches: cleanBatches.length ? cleanBatches : null,
        verified_by_admin: true,
        is_verified: true,
        added_by_master: true,
      } as any);
      setSaving(false);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from('listings').insert({
        user_id: user.id,
        type: category,
        title: form.name.trim(),
        description: desc || null,
        address: composedAddress || null,
        city: form.city || null,
        area: form.area || null,
        pin_code: form.pin_code || null,
        price: parseFloat(form.monthly_rate) || null,
        google_review_link: form.google_review_link || null,
        contact: form.contact_phone || null,
        approval_status: 'approved',
        added_by_master: true,
      } as any);
      setSaving(false);
      if (error) return toast.error(error.message);
    }

    toast.success(`${CATEGORIES.find((c) => c.key === category)?.label} added 🎉`);
    onOpenChange(false);
    onCreated?.();
    return undefined;
  };

  // ── Screens ─────────────────────────────────────────────────────────────

  const renderPricingStep = () => (
    <>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <Clock className="w-3.5 h-3.5" /> Pricing & schedule
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label>Monthly fee (₹)</Label>
          <Input
            type="number"
            placeholder="1500"
            value={form.monthly_rate}
            onChange={(e) => setForm({ ...form, monthly_rate: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
        <div>
          <Label>Total seats</Label>
          <Input
            type="number"
            value={form.total_seats}
            onChange={(e) => setForm({ ...form, total_seats: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
      </div>

      {isCoaching && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="flex items-center gap-1"><Clock className="w-3 h-3" /> Opens</Label>
              <Input
                type="time"
                value={form.open_time}
                onChange={(e) => setForm({ ...form, open_time: e.target.value })}
                className="mt-1 h-11"
              />
            </div>
            <div>
              <Label className="flex items-center gap-1"><Clock className="w-3 h-3" /> Closes</Label>
              <Input
                type="time"
                value={form.close_time}
                onChange={(e) => setForm({ ...form, close_time: e.target.value })}
                className="mt-1 h-11"
              />
            </div>
          </div>

          {/* Batches editor */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs">Batches (optional)</Label>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={addBatch}>
                <Plus className="w-3 h-3" /> Add batch
              </Button>
            </div>
            {batches.length === 0 && (
              <p className="text-[11px] text-muted-foreground">No batches yet. Add morning/evening shifts with their fees.</p>
            )}
            <div className="space-y-2">
              {batches.map((b, i) => (
                <div key={i} className="rounded-lg border border-border p-2 space-y-2 bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Batch name (e.g., Morning JEE)"
                      value={b.batch_name}
                      onChange={(e) => updateBatch(i, { batch_name: e.target.value })}
                      className="h-9 text-sm"
                    />
                    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-destructive" onClick={() => removeBatch(i)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Input type="time" value={b.start_time} onChange={(e) => updateBatch(i, { start_time: e.target.value })} className="h-9 text-xs" />
                    <Input type="time" value={b.end_time} onChange={(e) => updateBatch(i, { end_time: e.target.value })} className="h-9 text-xs" />
                    <Input type="number" placeholder="Fee ₹" value={b.fee} onChange={(e) => updateBatch(i, { fee: e.target.value })} className="h-9 text-xs" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-foreground">Active (visible to students)</p>
              <p className="text-[10px] text-muted-foreground">Toggle off to pause listing</p>
            </div>
            <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
          </div>
        </>
      )}
    </>
  );

  const renderLinksStep = () => (
    <>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <Link2 className="w-3.5 h-3.5" /> Address, links & map
      </div>
      <div>
        <Label>Full address</Label>
        <Input
          placeholder="House no, street, landmark…"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="mt-1 h-11"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label>Pin code</Label>
          <Input
            placeholder="411038"
            maxLength={6}
            value={form.pin_code}
            onChange={(e) => setForm({ ...form, pin_code: e.target.value.replace(/\D/g, '') })}
            className="mt-1 h-11"
          />
        </div>
        <div>
          <Label>City</Label>
          <Input
            placeholder="e.g., Pune"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
      </div>
      <div>
        <Label>Area / locality</Label>
        <Input
          placeholder="e.g., Kothrud"
          value={form.area}
          onChange={(e) => setForm({ ...form, area: e.target.value })}
          className="mt-1 h-11"
        />
      </div>
      <div className="pt-2 border-t space-y-3">
        <div>
          <Label>Google Maps link</Label>
          <Input
            placeholder="https://maps.app.goo.gl/…"
            value={form.google_maps_link}
            onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })}
            className="mt-1 h-11"
          />
        </div>

        {/* Live map preview — confirms the pin before publishing */}
        {(form.google_maps_link || form.address || form.pin_code) && (
          <div>
            <Label className="text-xs flex items-center gap-1 mb-1">
              <MapPin className="w-3 h-3" /> Map preview
            </Label>
            <MapPreview
              query={form.google_maps_link || [form.address, form.area, form.city, form.pin_code].filter(Boolean).join(', ')}
              height={160}
              showOpenButton={false}
            />
            <p className="text-[10px] text-muted-foreground mt-1">This is what students will see on the listing page.</p>
          </div>
        )}
        <div>
          <Label>Google Review link</Label>
          <Input
            placeholder="https://g.page/…"
            value={form.google_review_link}
            onChange={(e) => setForm({ ...form, google_review_link: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
        <div>
          <Label>Website (optional)</Label>
          <Input
            placeholder="https://example.com"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
        <div>
          <Label>Contact phone (optional)</Label>
          <Input
            placeholder="+91 9876543210"
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            className="mt-1 h-11"
          />
        </div>
      </div>
    </>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle className="text-base">Add new listing</DialogTitle>
          <DialogDescription className="text-xs">Step {step} of {totalSteps} · {stepLabels[step - 1]}</DialogDescription>
        </DialogHeader>

        {/* Progress dots */}
        <div className="px-5 pt-2 flex gap-1.5">
          {stepLabels.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${i + 1 <= step ? 'bg-accent' : 'bg-muted'}`}
            />
          ))}
        </div>

        <div className="px-5 py-4 max-h-[60vh] overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              {currentScreen === 'category' && (
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map((c) => {
                    const Icon = c.icon;
                    const active = category === c.key;
                    return (
                      <button
                        key={c.key}
                        onClick={() => setCategory(c.key)}
                        className={`text-left p-3 rounded-xl border-2 transition-all ${
                          active ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/40'
                        }`}
                      >
                        <Icon className={`w-5 h-5 mb-1.5 ${active ? 'text-accent' : 'text-muted-foreground'}`} />
                        <p className="text-sm font-semibold text-foreground">{c.label}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{c.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentScreen === 'identity' && (
                <>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Info className="w-3.5 h-3.5" /> Identity & branding
                  </div>

                  {/* Logo uploader — square preview with crop */}
                  <div className="flex items-center gap-3">
                    <div className="relative w-20 h-20 rounded-2xl bg-muted border-2 border-dashed border-border overflow-hidden shrink-0">
                      {form.logo_url ? (
                        <img src={form.logo_url} alt="logo preview" className="w-full h-full object-cover" />
                      ) : uploading ? (
                        <div className="w-full h-full flex items-center justify-center">
                          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Upload className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground">Logo / cover image</p>
                      <p className="text-[10px] text-muted-foreground mb-2">Square 1:1 looks best. You can crop after picking.</p>
                      <div className="flex gap-1.5 flex-wrap">
                        <label className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border text-[11px] cursor-pointer hover:bg-muted">
                          <Upload className="w-3 h-3" /> {form.logo_url ? 'Change' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setCropFile(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {form.logo_url && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, logo_url: '' })}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-border text-[11px] text-destructive hover:bg-destructive/5"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label>Name *</Label>
                    <Input
                      autoFocus
                      placeholder={category === 'coaching' ? 'e.g., Elite Coaching' : 'e.g., Sunrise PG'}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-1 h-11"
                    />
                  </div>
                  {category === 'coaching' && (
                    <div>
                      <Label>Specialty</Label>
                      <Select value={form.specialty} onValueChange={(v) => setForm({ ...form, specialty: v })}>
                        <SelectTrigger className="mt-1 h-11"><SelectValue placeholder="Pick specialty" /></SelectTrigger>
                        <SelectContent>
                          {SPECIALTIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div>
                    <Label>Short description</Label>
                    <Textarea
                      placeholder="One-line tagline or what makes it special…"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="mt-1 min-h-[80px]"
                    />
                  </div>
                </>
              )}

              {currentScreen === 'classes' && isCoaching && (
                <>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <GraduationCap className="w-3.5 h-3.5" /> Classes & courses you teach
                  </div>
                  <div>
                    <Label className="text-xs">Classes</Label>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {CLASSES.map((c) => {
                        const active = form.classes.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => toggleChip('classes', c)}
                            className={`px-3 h-8 text-xs rounded-full border-2 transition-all ${
                              active ? 'border-accent bg-accent text-accent-foreground' : 'border-border bg-background text-foreground hover:border-accent/50'
                            }`}
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Streams</Label>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {STREAMS.map((s) => {
                        const active = form.streams.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => toggleChip('streams', s)}
                            className={`px-3 h-8 text-xs rounded-full border-2 transition-all ${
                              active ? 'border-accent bg-accent text-accent-foreground' : 'border-border bg-background text-foreground hover:border-accent/50'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <Label>Other course (free text)</Label>
                    <Input
                      placeholder="e.g., Foundation 8th, Olympiad…"
                      value={form.other_course}
                      onChange={(e) => setForm({ ...form, other_course: e.target.value })}
                      className="mt-1 h-11"
                    />
                  </div>
                </>
              )}

              {currentScreen === 'pricing' && renderPricingStep()}
              {currentScreen === 'links' && renderLinksStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sticky footer */}
        <div className="border-t border-border px-5 py-3 flex items-center gap-3 bg-background">
          <Button variant="outline" className="flex-1 h-10" onClick={back} disabled={step === 1}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <span className="text-xs text-muted-foreground font-medium px-1">{step}/{totalSteps}</span>
          {step < totalSteps ? (
            <Button className="flex-1 h-10" onClick={next}>
              Next <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button className="flex-1 h-10" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (<><Check className="w-4 h-4 mr-1" /> Create</>)}
            </Button>
          )}
        </div>
      </DialogContent>
      <ImageCropDialog
        open={!!cropFile}
        file={cropFile}
        aspect={1}
        title="Crop logo (1:1)"
        onClose={() => setCropFile(null)}
        onCropped={(blob) => {
          setCropFile(null);
          handleLogoUpload(blob, 'png');
        }}
      />
    </Dialog>
  );
};
