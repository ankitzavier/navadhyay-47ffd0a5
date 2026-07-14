import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '@/hooks/useLibrary';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminLayout from '@/components/AdminLayout';
import { Loader2, Save, ArrowLeft, ArrowRight, Plus, Trash2, ImagePlus, BookOpen, Armchair, Info, MapPin, Check, AtSign, User, Phone, MessageCircle, X, Camera, Download, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { FacilitiesEditor } from '@/components/admin/FacilitiesEditor';
import { Facility, decodeFacilities, encodeFacilities } from '@/lib/facilities';
import { Switch } from '@/components/ui/switch';
import { getOfflineLocation, saveOfflineLocation, removeOfflineLocation, estimateOfflineStorage, listOfflineLocations } from '@/lib/mapCache';
import { Progress } from '@/components/ui/progress';

interface Shift { name: string; start: string; end: string; subject?: string; price?: string | number; }

const STEPS = [
  { id: 1, label: 'Identity', icon: BookOpen, hint: 'Logo, name & type' },
  { id: 2, label: 'Hours & Type', icon: Armchair, hint: 'Opening hours' },
  { id: 3, label: 'Facilities', icon: Armchair, hint: 'Seats, pricing, photos' },
  { id: 4, label: 'About', icon: Info, hint: 'About, contact & review link' },
  { id: 5, label: 'Address', icon: MapPin, hint: 'Where you are' },
];

const Settings = () => {
  const { data: library } = useLibrary();
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [form, setForm] = useState({
    name: '', business_type: 'library',
    total_seats: 0, pricing_model: 'monthly',
    hourly_rate: 0, monthly_rate: 0,
    opening_time: '06:00', closing_time: '22:00',
    description: '', about: '', google_maps_link: '',
    flat: '', area: '', city: '', pin_code: '',
    phone: '', whatsapp: '',
    admin_username: '',
    admin_display_name: '',
  });
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [gallery, setGallery] = useState<string[]>([]);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-fill from library + admin profile (only when our local field is still empty so we
  // don't clobber edits the user has already typed).
  useEffect(() => {
    if (library) {
      const lib: any = library;
      // Phone is no longer exposed via direct table reads — fetch it through
      // the owner-only RPC and merge it into the form once it arrives.
      let phoneVal = '';
      let waVal = '';
      (async () => {
        const { data: secret } = await supabase.rpc('get_library_phone', { _library_id: lib.id });
        if (!secret) return;
        let p = '', w = '';
        try {
          const parsed = typeof secret === 'string' ? JSON.parse(secret) : secret;
          p = parsed?.phone || '';
          w = parsed?.whatsapp || '';
        } catch {
          p = String(secret);
        }
        setForm((prev) => ({ ...prev, phone: prev.phone || p, whatsapp: prev.whatsapp || w }));
      })();
      setForm((prev) => ({
        ...prev,
        name: prev.name || lib.name || '',
        business_type: prev.business_type !== 'library' ? prev.business_type : (lib.business_type || 'library'),
        total_seats: prev.total_seats || lib.total_seats || 0,
        pricing_model: prev.pricing_model !== 'monthly' ? prev.pricing_model : (lib.pricing_model || 'monthly'),
        hourly_rate: prev.hourly_rate || Number(lib.hourly_rate) || 0,
        monthly_rate: prev.monthly_rate || Number(lib.monthly_rate) || 0,
        opening_time: prev.opening_time !== '06:00' ? prev.opening_time : (lib.opening_time || '06:00'),
        closing_time: prev.closing_time !== '22:00' ? prev.closing_time : (lib.closing_time || '22:00'),
        description: prev.description || lib.description || '',
        about: prev.about || lib.about || '',
        google_maps_link: prev.google_maps_link || lib.google_maps_link || '',
        flat: prev.flat || lib.address || '',
        area: prev.area || lib.area || '',
        city: prev.city || lib.city || '',
        pin_code: prev.pin_code || lib.pin_code || '',
        phone: prev.phone || phoneVal,
        whatsapp: prev.whatsapp || waVal,
      }));
      const isCoaching = (lib.business_type || 'library') === 'coaching';
      const libSlots = isCoaching ? lib.batches : lib.shifts;
      if (Array.isArray(libSlots) && libSlots.length > 0 && shifts.length === 0) setShifts(libSlots);
      if (Array.isArray(lib.amenities) && facilities.length === 0) setFacilities(decodeFacilities(lib.amenities));
      if (Array.isArray(lib.images) && gallery.length === 0) setGallery(lib.images);
    }
  }, [library]);

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        admin_username: prev.admin_username || (profile as any).username || '',
        admin_display_name: prev.admin_display_name || profile.display_name || '',
      }));
    }
  }, [profile]);

  // Live username availability
  useEffect(() => {
    const handle = form.admin_username.replace(/^@/, '').trim().toLowerCase();
    const current = ((profile as any)?.username || '').toLowerCase();
    if (!handle) { setUsernameStatus('idle'); return; }
    if (handle === current) { setUsernameStatus('available'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) { setUsernameStatus('invalid'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('username', handle)
        .maybeSingle();
      setUsernameStatus(data && data.user_id !== user?.id ? 'taken' : 'available');
    }, 300);
    return () => clearTimeout(t);
  }, [form.admin_username, profile, user]);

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

  const handleAddGalleryPhoto = async (file: File | null) => {
    if (!file || !library) return;
    if (!file.type.startsWith('image/')) { toast.error('Pick an image'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error('Max 8MB'); return; }
    if (gallery.length >= 6) { toast.error('Max 6 photos'); return; }
    setGalleryUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `photos/${library.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('library-images').upload(path, file);
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('library-images').getPublicUrl(path);
      setGallery((prev) => [...prev, urlData.publicUrl]);
    } catch (err: any) { toast.error(err.message); }
    setGalleryUploading(false);
  };

  const removeGalleryPhoto = (idx: number) => setGallery((prev) => prev.filter((_, i) => i !== idx));

  const shiftLabel = form.business_type === 'coaching' ? 'Batch' : 'Shift';
  const addShift = () => setShifts([...shifts, { name: `${shiftLabel} ${shifts.length + 1}`, start: '06:00', end: '14:00' }]);
  const updateShift = (i: number, key: keyof Shift, value: string) => {
    const updated = [...shifts];
    updated[i] = { ...updated[i], [key]: value };
    setShifts(updated);
  };
  const removeShift = (i: number) => setShifts(shifts.filter((_, idx) => idx !== i));

  const validateStep = (s: number): boolean => {
    const e: Record<string, string> = {};
    if (s === 1 && !form.name.trim()) e.name = 'Name is required';
    if (s === 5) {
      if (form.pin_code && !/^\d{6}$/.test(form.pin_code)) e.pin_code = 'Pin code must be 6 digits';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < 5) setStep(step + 1);
  };

  const handleSave = async () => {
    if (!library) return;
    if (!validateStep(5)) return;
    if (form.admin_username && (usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'checking')) {
      toast.error('Please pick a valid, available username');
      setStep(1);
      return;
    }
    setLoading(true);
    const composedAddress = [form.flat, form.area, form.city, form.pin_code].filter(Boolean).join(', ');
    const isCoaching = form.business_type === 'coaching';
    const contactJson = JSON.stringify({ phone: form.phone.trim(), whatsapp: (form.whatsapp || form.phone).trim() });
    const payload: any = {
      name: form.name, business_type: form.business_type,
      total_seats: form.total_seats, pricing_model: form.pricing_model,
      hourly_rate: form.hourly_rate, monthly_rate: form.monthly_rate,
      opening_time: form.opening_time, closing_time: form.closing_time,
      description: form.description || null, about: form.about || null,
      google_maps_link: form.google_maps_link || null,
      address: composedAddress || null, area: form.area || null,
      city: form.city || null, pin_code: form.pin_code || null,
      contact_phone: form.phone.trim() ? contactJson : null,
      amenities: encodeFacilities(facilities),
      images: gallery,
    };
    if (isCoaching) {
      payload.batches = shifts;
      payload.shifts = [];
    } else {
      payload.shifts = shifts;
    }
    const { error } = await supabase.from('libraries').update(payload).eq('id', library.id);
    // Save admin profile (username + display name) in the same flow
    if (user) {
      const cleanUsername = form.admin_username.replace(/^@/, '').trim().toLowerCase() || null;
      await supabase.from('profiles').update({
        username: cleanUsername,
        display_name: form.admin_display_name || (profile as any)?.display_name || null,
      } as any).eq('user_id', user.id);
      await refreshProfile();
    }
    setLoading(false);
    if (error) { toast.error(error.message); }
    else {
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      toast.success('Settings saved! 🎉');
      navigate(-1);
    }
  };

  const currentLogoUrl = (library as any)?.logo_url;
  const progress = (step / 5) * 100;

  return (
    <AdminLayout title="Library Settings">
      <div className="max-w-2xl mx-auto px-4 py-6 pb-32">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">Settings</h1>
            <p className="text-xs text-muted-foreground">Step {step} of 5 · {STEPS[step - 1].hint}</p>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5 mb-5">
          {STEPS.map((s) => (
            <button
              key={s.id}
              onClick={() => { if (validateStep(step)) setStep(s.id); }}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s.id < step ? 'bg-accent' : s.id === step ? 'bg-accent' : 'bg-muted'
              }`}
              aria-label={`Go to step ${s.id}`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {/* STEP 1 — Identity (Logo + Name + Type) */}
            {step === 1 && (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold">Identity</h2>
                </div>
                <div>
                  <Label>Logo</Label>
                  <div className="flex items-center gap-3 mt-1">
                    <label className="cursor-pointer relative shrink-0">
                      {currentLogoUrl ? (
                        <img src={currentLogoUrl} alt="Logo" className="w-20 h-20 rounded-2xl object-cover border-2 border-border" />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-muted flex flex-col items-center justify-center border-2 border-dashed border-border">
                          <ImagePlus className="w-6 h-6 text-muted-foreground" />
                          <span className="text-[9px] text-muted-foreground mt-0.5">Add</span>
                        </div>
                      )}
                      {logoUploading && (
                        <div className="absolute inset-0 rounded-2xl bg-background/70 flex items-center justify-center">
                          <Loader2 className="w-5 h-5 animate-spin text-accent" />
                        </div>
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) { setLogoFile(f); setTimeout(() => handleLogoUpload(), 100); }
                      }} />
                    </label>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground">Tap photo to {currentLogoUrl ? 'change' : 'upload'}</p>
                      <p className="text-[10px] text-muted-foreground">Square 512×512 looks best</p>
                      {logoFile && !logoUploading && (
                        <Button size="sm" className="mt-1.5 gap-1 h-7 text-xs" onClick={handleLogoUpload} disabled={logoUploading}>
                          <ImagePlus className="w-3 h-3" /> Upload now
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Personal admin handle (shown like student profile) */}
                <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-accent" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your personal handle</h3>
                  </div>
                  <div>
                    <Label className="text-xs">Your name</Label>
                    <Input
                      value={form.admin_display_name}
                      onChange={(e) => setForm({ ...form, admin_display_name: e.target.value })}
                      placeholder="What should students call you?"
                      className="mt-1 h-10"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Username (your @handle)</Label>
                    <div className="relative mt-1">
                      <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        value={form.admin_username}
                        onChange={(e) => setForm({ ...form, admin_username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() })}
                        placeholder="yourname"
                        className="pl-9 h-10"
                        maxLength={20}
                      />
                    </div>
                    <p className="text-[10px] mt-1">
                      {usernameStatus === 'checking' && <span className="text-muted-foreground">Checking…</span>}
                      {usernameStatus === 'available' && form.admin_username && <span className="text-green-600">✓ Available — navadhyay.app/u/{form.admin_username}</span>}
                      {usernameStatus === 'taken' && <span className="text-destructive">✗ Already taken</span>}
                      {usernameStatus === 'invalid' && <span className="text-destructive">3-20 chars, letters/numbers/underscore only</span>}
                      {usernameStatus === 'idle' && <span className="text-muted-foreground">Public profile: navadhyay.app/u/yourname</span>}
                    </p>
                  </div>
                </div>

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
                <div>
                  <Label>Name *</Label>
                  <Input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); if (errors.name) setErrors({ ...errors, name: '' }); }} className="mt-1 h-11" placeholder="e.g., Sharma Library" />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
              </div>
            )}

            {/* STEP 2 — Hours */}
            {step === 2 && (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold">Hours & {shiftLabel}s</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Opening</Label><Input type="time" value={form.opening_time} onChange={(e) => setForm({ ...form, opening_time: e.target.value })} className="mt-1 h-11" /></div>
                  <div><Label>Closing</Label><Input type="time" value={form.closing_time} onChange={(e) => setForm({ ...form, closing_time: e.target.value })} className="mt-1 h-11" /></div>
                </div>
                <div className="border-t pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium">{shiftLabel}s</p>
                    <Button variant="outline" size="sm" className="gap-1 h-8" onClick={addShift}>
                      <Plus className="w-3 h-3" /> Add
                    </Button>
                  </div>
                  {shifts.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No {shiftLabel.toLowerCase()}s yet. Add one above.</p>
                  ) : (
                    <div className="space-y-2">
                      {shifts.map((shift, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-muted/50 space-y-2">
                          <div className="flex items-center gap-2">
                            <Input value={shift.name} onChange={(e) => updateShift(i, 'name', e.target.value)} className="h-9 flex-1 text-sm" placeholder={`${shiftLabel} name`} />
                            <Input type="time" value={shift.start} onChange={(e) => updateShift(i, 'start', e.target.value)} className="h-9 w-24" />
                            <span className="text-xs text-muted-foreground">to</span>
                            <Input type="time" value={shift.end} onChange={(e) => updateShift(i, 'end', e.target.value)} className="h-9 w-24" />
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive" onClick={() => removeShift(i)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                          {form.business_type === 'coaching' && (
                            <div className="grid grid-cols-2 gap-2">
                              <Input value={shift.subject || ''} onChange={(e) => updateShift(i, 'subject' as any, e.target.value)} className="h-9 text-sm" placeholder="Subject (e.g. Maths)" />
                              <Input type="number" value={shift.price ?? ''} onChange={(e) => updateShift(i, 'price' as any, e.target.value)} className="h-9 text-sm" placeholder="Price ₹/mo" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3 — Facilities & Pricing */}
            {step === 3 && (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold">Facilities & Pricing</h2>
                </div>
                <div><Label>Total Seats</Label><Input type="number" value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: parseInt(e.target.value) || 0 })} className="mt-1 h-11" /></div>
                <div>
                  <Label>Pricing Model</Label>
                  <Select value={form.pricing_model} onValueChange={(v) => setForm({ ...form, pricing_model: v })}>
                    <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="both">Both</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Hourly Rate (₹)</Label><Input type="number" value={form.hourly_rate || ''} onChange={(e) => setForm({ ...form, hourly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" /></div>
                  <div><Label>Monthly Rate (₹)</Label><Input type="number" value={form.monthly_rate || ''} onChange={(e) => setForm({ ...form, monthly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" /></div>
                </div>

                <div className="border-t pt-4">
                  <Label className="text-sm font-medium">Facilities & Amenities</Label>
                  <p className="text-[11px] text-muted-foreground mb-2">AC, Non-AC, Fan, WiFi, books — same as onboarding.</p>
                  <FacilitiesEditor value={facilities} onChange={setFacilities} />
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Showcase Photos</Label>
                    <span className="text-[10px] text-muted-foreground">{gallery.length}/6</span>
                  </div>
                  {gallery.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-2">
                      {gallery.map((url, idx) => (
                        <div key={idx} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-border bg-muted">
                          <img src={url} alt={`photo-${idx}`} className="w-full h-full object-cover" />
                          <button type="button" onClick={() => removeGalleryPhoto(idx)} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {gallery.length < 6 && (
                    <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-accent transition-colors">
                      {galleryUploading ? (
                        <Loader2 className="w-6 h-6 animate-spin text-accent" />
                      ) : (
                        <>
                          <Camera className="w-6 h-6 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Tap to add photo</span>
                        </>
                      )}
                      <input type="file" accept="image/*" className="hidden" disabled={galleryUploading}
                        onChange={(e) => { const f = e.target.files?.[0] || null; handleAddGalleryPhoto(f); e.target.value = ''; }} />
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* STEP 4 — About + Google Review */}
            {step === 4 && (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold">About & Contact</h2>
                </div>
                <div>
                  <Label>Tagline / Short Description</Label>
                  <Input placeholder="One-line about your place" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 h-11" maxLength={120} />
                </div>
                <div>
                  <Label>About (long description)</Label>
                  <Textarea placeholder="Tell students what makes your place special..." value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className="mt-1 min-h-[110px]" />
                </div>
                <div className="border-t pt-3 space-y-3">
                  <div>
                    <Label>Contact Number</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-11 pl-9" />
                    </div>
                  </div>
                  <div>
                    <Label>WhatsApp Number</Label>
                    <div className="relative mt-1">
                      <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input type="tel" placeholder="Same as contact, or different" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="h-11 pl-9" />
                    </div>
                  </div>
                </div>
                <div className="border-t pt-3">
                  <Label>Google Review Link</Label>
                  <Input placeholder="https://g.page/..." value={form.google_maps_link} onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })} className="mt-1 h-11" />
                  <p className="text-[11px] text-muted-foreground mt-1">Students will see this on your profile to leave a Google review.</p>
                </div>
              </div>
            )}

            {/* STEP 5 — Address */}
            {step === 5 && (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-accent" />
                  <h2 className="text-sm font-semibold">Address</h2>
                </div>
                <div><Label>Flat / House / Building No.</Label><Input placeholder="e.g., A-12, 2nd floor" value={form.flat} onChange={(e) => setForm({ ...form, flat: e.target.value })} className="mt-1 h-11" /></div>
                <div><Label>Area / Locality</Label><Input placeholder="e.g., Kothrud" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="mt-1 h-11" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>City</Label><Input placeholder="e.g., Pune" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 h-11" /></div>
                  <div>
                    <Label>Pin Code</Label>
                    <Input placeholder="411038" maxLength={6} value={form.pin_code} onChange={(e) => { setForm({ ...form, pin_code: e.target.value.replace(/\D/g, '') }); if (errors.pin_code) setErrors({ ...errors, pin_code: '' }); }} className="mt-1 h-11" />
                    {errors.pin_code && <p className="text-xs text-destructive mt-1">{errors.pin_code}</p>}
                  </div>
                </div>
                <OfflineLocationRow
                  libraryId={library?.id}
                  name={form.name || library?.name || 'My Library'}
                  address={[form.flat, form.area, form.city, form.pin_code].filter(Boolean).join(', ')}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sticky bottom CTA */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="outline"
            className="flex-1 h-11"
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <div className="text-xs text-muted-foreground font-medium px-2">{step}/5</div>
          {step < 5 ? (
            <Button className="flex-1 h-11" onClick={handleNext}>
              Next <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button className="flex-1 h-11" onClick={handleSave} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (<><Check className="w-4 h-4 mr-1" /> Save</>)}
            </Button>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default Settings;

/* ------------------------------------------------------------------ */
/* Offline-availability toggle for the library address (Step 5)        */
/* ------------------------------------------------------------------ */
function OfflineLocationRow({ libraryId, name, address }: { libraryId?: string; name: string; address: string }) {
  const id = libraryId || 'my-library';
  const [saved, setSaved] = useState<boolean>(() => !!getOfflineLocation(id));
  const [progress, setProgress] = useState<number>(() => (getOfflineLocation(id) ? 100 : 0));
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState(() => estimateOfflineStorage());
  const [items, setItems] = useState(() => listOfflineLocations());
  const canSave = !!address.trim();

  const refresh = () => {
    setStorage(estimateOfflineStorage());
    setItems(listOfflineLocations());
  };

  const runProgress = (to: number, done: () => void) => {
    setBusy(true);
    setProgress(0);
    let p = 0;
    const tick = () => {
      p = Math.min(to, p + (to === 100 ? 12 + Math.random() * 18 : 25));
      setProgress(p);
      if (p < to) setTimeout(tick, 60);
      else { done(); setBusy(false); }
    };
    tick();
  };

  const handleToggle = (next: boolean) => {
    if (next) {
      if (!canSave) { toast.error('Add an address first'); return; }
      runProgress(100, () => {
        saveOfflineLocation({ id, name, address });
        setSaved(true);
        refresh();
        toast.success('Saved for offline access');
      });
    } else {
      runProgress(0, () => {
        removeOfflineLocation(id);
        setSaved(false);
        setProgress(0);
        refresh();
        toast.success('Removed offline copy');
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="mt-2 rounded-xl border border-dashed border-border bg-muted/30 p-3"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
          {busy ? <Loader2 className="w-4 h-4 text-accent animate-spin" />
            : saved ? <Download className="w-4 h-4 text-accent" />
            : <WifiOff className="w-4 h-4 text-muted-foreground" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground leading-tight">Download for offline</p>
          <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
            Keeps this address, coordinates &amp; last preview available when the network drops.
          </p>
        </div>
        <Switch checked={saved} onCheckedChange={handleToggle} disabled={!canSave || busy} />
      </div>

      {/* Progress bar (only while active or in-progress) */}
      <AnimatePresence>
        {(busy || (saved && progress > 0)) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-2.5 overflow-hidden"
          >
            <Progress value={progress} className="h-1.5" />
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[10px] text-muted-foreground font-medium">
                {busy ? `Saving… ${Math.round(progress)}%` : 'Saved locally'}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">
                ≈ {storage.label} on device
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cached items list — subtle stagger */}
      {items.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-border/60">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            Cached ({items.length})
          </p>
          <motion.ul
            className="space-y-1"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
            }}
          >
            {items.slice(0, 4).map((loc) => (
              <motion.li
                key={loc.id}
                variants={{
                  hidden: { opacity: 0, y: 4 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
                }}
                className="flex items-center gap-2 text-[11px] text-foreground/80"
              >
                <MapPin className="w-3 h-3 text-accent shrink-0" />
                <span className="truncate flex-1">{loc.name}</span>
                <span className="text-muted-foreground text-[10px] shrink-0">
                  {new Date(loc.savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </span>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      )}
    </motion.div>
  );
}

