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
  Sparkles, Home, Hotel, School, ArrowLeft, ArrowRight, Check, Loader2,
  MapPin, Info, Coins, Upload, GraduationCap, Clock,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type WizardCategory = 'coaching' | 'hostel' | 'pg' | 'school';

const CATEGORIES: { key: WizardCategory; label: string; icon: any; desc: string }[] = [
  { key: 'coaching', label: 'Coaching', icon: Sparkles, desc: 'JEE / NEET / UPSC / SSC' },
  { key: 'hostel', label: 'Hostel', icon: Hotel, desc: 'Student hostel rooms' },
  { key: 'pg', label: 'PG', icon: Home, desc: 'Paying guest accommodation' },
  { key: 'school', label: 'School', icon: School, desc: 'School or institution' },
];

const SPECIALTIES = ['JEE', 'NEET', 'UPSC', 'SSC', 'Banking', 'CAT', 'Other'];
const CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'Drop', 'UG', 'PG'];
const STREAMS = ['Science', 'Commerce', 'Arts', 'Engineering', 'Medical', 'Other'];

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
  const [form, setForm] = useState({
    name: '', specialty: '', description: '', logo_url: '',
    classes: [] as string[], streams: [] as string[], other_course: '',
    address: '', pin_code: '', city: '', area: '',
    monthly_rate: '', total_seats: '20',
    open_time: '09:00', close_time: '20:00', is_active: true,
    google_maps_link: '', google_review_link: '',
  });

  useEffect(() => {
    if (open) {
      setStep(1);
      setCategory(defaultCategory || 'coaching');
      setForm({
        name: '', specialty: '', description: '', logo_url: '',
        classes: [], streams: [], other_course: '',
        address: '', pin_code: '', city: '', area: '',
        monthly_rate: '', total_seats: '20',
        open_time: '09:00', close_time: '20:00', is_active: true,
        google_maps_link: '', google_review_link: '',
      });
    }
  }, [open, defaultCategory]);

  const isCoaching = category === 'coaching' || category === 'school';

  const handleLogoUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `coaching-logos/${user.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('library-images').upload(path, file, { upsert: true });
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

  const totalSteps = isCoaching ? 4 : 3;
  const stepLabels = isCoaching
    ? ['Category', 'Identity', 'Class & Course', 'Address & Pricing']
    : ['Category', 'Identity', 'Address & Pricing'];

  const next = () => {
    if (step === 2 && !form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    const lastAddrStep = totalSteps;
    if (step === lastAddrStep && form.pin_code && !/^\d{6}$/.test(form.pin_code)) {
      toast.error('Pin code must be 6 digits');
      return;
    }
    setStep((s) => Math.min(totalSteps, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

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

    if (isCoaching) {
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
        approval_status: 'approved',
        logo_url: form.logo_url || null,
        classes: form.classes.length ? form.classes : null,
        streams: form.streams.length ? form.streams : null,
        open_time: form.open_time || null,
        close_time: form.close_time || null,
        is_active: form.is_active,
        verified_by_admin: true, // master-created → trusted from day one
        is_verified: true,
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
        approval_status: 'approved',
      } as any);
      setSaving(false);
      if (error) return toast.error(error.message);
    }

    toast.success(`${CATEGORIES.find((c) => c.key === category)?.label} added 🎉`);
    onOpenChange(false);
    onCreated?.();
  };

  const renderAddressStep = () => (
    <>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <MapPin className="w-3.5 h-3.5" /> Where is it & how much?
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
      <div className="grid grid-cols-2 gap-2 pt-2 border-t">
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
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-foreground">Active (visible to students)</p>
              <p className="text-[10px] text-muted-foreground">Toggle off to pause listing</p>
            </div>
            <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
          </div>
        </>
      )}
      <div>
        <Label>Google Maps link</Label>
        <Input
          placeholder="https://maps.app.goo.gl/…"
          value={form.google_maps_link}
          onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })}
          className="mt-1 h-11"
        />
      </div>
      <div>
        <Label>Google Review link</Label>
        <Input
          placeholder="https://g.page/…"
          value={form.google_review_link}
          onChange={(e) => setForm({ ...form, google_review_link: e.target.value })}
          className="mt-1 h-11"
        />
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
              {step === 1 && (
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

              {step === 2 && (
                <>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Info className="w-3.5 h-3.5" /> Identity & branding
                  </div>

                  {/* Logo uploader */}
                  <div className="flex items-center gap-3">
                    <label className="relative w-16 h-16 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center cursor-pointer overflow-hidden hover:border-accent transition-colors shrink-0">
                      {form.logo_url ? (
                        <img src={form.logo_url} alt="logo" className="w-full h-full object-cover" />
                      ) : uploading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      ) : (
                        <Upload className="w-5 h-5 text-muted-foreground" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
                      />
                    </label>
                    <div className="text-xs text-muted-foreground">
                      <p className="font-medium text-foreground">Logo (optional)</p>
                      <p className="text-[10px]">PNG/JPG, square works best</p>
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

              {step === 3 && isCoaching && (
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

              {/* Address step is the last one */}
              {step === totalSteps && renderAddressStep()}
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
    </Dialog>
  );
};
