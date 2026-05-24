import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  BookOpen, MapPin, ArrowRight, ArrowLeft, Loader2, Building2, Home, School,
  Sparkles, Camera, AtSign, GraduationCap, Phone, MessageCircle, ImagePlus, X,
  CheckCircle2, Crown, Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ImageCropDialog } from '@/components/ImageCropDialog';
import { FacilitiesEditor } from '@/components/admin/FacilitiesEditor';
import { Facility, encodeFacilities } from '@/lib/facilities';
import PinPickerMap from '@/components/maps/PinPickerMap';
import { burstConfetti } from '@/lib/confetti';

const businessTypes = [
  { value: 'library', label: 'Library', icon: BookOpen, desc: 'Reading & study space' },
  { value: 'coaching', label: 'Coaching', icon: GraduationCap, desc: 'Tutoring & classes' },
  { value: 'hostel', label: 'Hostel', icon: Building2, desc: 'Student accommodation' },
  { value: 'pg', label: 'PG / Rooms', icon: Home, desc: 'Paying guest rooms' },
  { value: 'school', label: 'School', icon: School, desc: 'Educational institution' },
];

const Onboarding = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Step 1: identity
  const [name, setName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [tagline, setTagline] = useState('');
  const [about, setAbout] = useState('');
  const [selectedType, setSelectedType] = useState('library');

  // Step 2: facilities
  const [facilities, setFacilities] = useState<Facility[]>([]);

  // Step 3: contact + address
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [googleMapsLink, setGoogleMapsLink] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Step 4: photos
  const [logoBlob, setLogoBlob] = useState<Blob | null>(null);
  const [photoBlobs, setPhotoBlobs] = useState<Blob[]>([]);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [cropMode, setCropMode] = useState<'logo' | 'photo'>('logo');

  useEffect(() => {
    if (!profile) return;
    setCity((c) => c || (profile as any).city || '');
    setPinCode((p) => p || (profile as any).pin_code || '');
    setArea((a) => a || (profile as any).area || '');
    if (!adminUsername && (profile as any)?.username) {
      setAdminUsername(((profile as any).username || '').toLowerCase());
    }
  }, [profile]);

  useEffect(() => {
    const handle = adminUsername.replace(/^@/, '').trim().toLowerCase();
    const current = ((profile as any)?.username || '').toLowerCase();
    if (!handle) { setUsernameStatus('idle'); return; }
    if (handle === current) { setUsernameStatus('available'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) { setUsernameStatus('invalid'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      const { data } = await supabase.from('profiles_public').select('user_id').eq('username', handle).maybeSingle();
      setUsernameStatus(data && data.user_id !== user?.id ? 'taken' : 'available');
    }, 300);
    return () => clearTimeout(t);
  }, [adminUsername, profile, user]);

  const typeLabel = businessTypes.find(b => b.value === selectedType)?.label || 'Business';

  const handlePickFile = (mode: 'logo' | 'photo', file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please pick an image'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error('Max 8MB'); return; }
    setCropMode(mode);
    setPendingFile(file);
  };

  const handleCropped = (blob: Blob) => {
    if (cropMode === 'logo') setLogoBlob(blob);
    else setPhotoBlobs((prev) => [...prev, blob].slice(0, 3));
    setPendingFile(null);
  };

  const uploadBlob = async (blob: Blob, folder: string): Promise<string | null> => {
    if (!user) return null;
    const path = `${folder}/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage.from('library-images').upload(path, blob, { contentType: 'image/jpeg' });
    if (error) return null;
    return supabase.storage.from('library-images').getPublicUrl(path).data.publicUrl;
  };

  const canNext = () => {
    if (step === 0) return !!name.trim() && usernameStatus !== 'taken' && usernameStatus !== 'invalid';
    if (step === 2) return !!phone.trim() && !!address.trim() && !!city.trim();
    return true;
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (!name.trim()) { toast.error('Name is required'); return; }
    if (!phone.trim() || !address.trim()) { toast.error('Contact & address required'); return; }
    setLoading(true);
    try {
      const logoUrl = logoBlob ? await uploadBlob(logoBlob, 'logos') : null;
      const imageUrls: string[] = [];
      for (const b of photoBlobs) {
        const url = await uploadBlob(b, 'photos');
        if (url) imageUrls.push(url);
      }

      const contactJson = JSON.stringify({ phone: phone.trim(), whatsapp: whatsapp.trim() || phone.trim() });

      const { data: createdLibrary, error } = await supabase.from('libraries').insert({
        admin_id: user.id,
        name: name.trim(),
        description: tagline || null,
        about: about || null,
        address,
        city: city || null,
        area: area || null,
        pin_code: pinCode || null,
        contact_phone: contactJson,
        google_maps_link: googleMapsLink || null,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        business_type: selectedType,
        logo_url: logoUrl,
        images: imageUrls,
        amenities: encodeFacilities(facilities),
        total_seats: 0,
        pricing_model: 'monthly',
        monthly_rate: 0,
        hourly_rate: 0,
      } as any).select('*').single();
      if (error) throw error;

      // Mirror in hostels/pgs marketplace tables
      if (selectedType === 'hostel') {
        await supabase.from('hostels').insert({
          owner_id: user.id, name, address, city, rent: 0,
          contact_phone: contactJson, images: imageUrls,
          amenities: facilities.map(f => f.name),
        } as any);
      } else if (selectedType === 'pg') {
        await supabase.from('pgs').insert({
          owner_id: user.id, name, address, city, rent: 0,
          contact_phone: contactJson, images: imageUrls,
          amenities: facilities.map(f => f.name),
        } as any);
      }

      const cleanUsername = adminUsername.replace(/^@/, '').trim().toLowerCase() || null;
      const profileUpdate: any = {
        onboarding_complete: true,
        city: city || null,
        pin_code: pinCode || null,
        area: area || null,
      };
      if (cleanUsername && usernameStatus === 'available') profileUpdate.username = cleanUsername;
      await supabase.from('profiles').update(profileUpdate).eq('user_id', user.id);
      await refreshProfile();
      queryClient.setQueryData(['library', user.id], createdLibrary);
      await queryClient.invalidateQueries({ queryKey: ['library', user.id] });
      await new Promise(r => setTimeout(r, 300));
      toast.success(`${typeLabel} setup complete!`);
      burstConfetti();
      setStep(4); // Show congrats + subscription prompt
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 5;
  const stepTitles = ['Identity', 'Facilities & Pricing', 'Contact & Address', 'Photos', "You're all set!"];

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center gap-2 mb-6">
          {Array.from({ length: totalSteps }, (_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-accent' : 'bg-muted'}`} />
          ))}
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">{stepTitles[step]}</h1>
            <p className="text-sm text-muted-foreground">Step {step + 1} of {totalSteps}</p>
          </div>
        </div>

        {/* Step 1 — Identity & Business */}
        {step === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sparkles className="w-4 h-4 text-accent" /> Tell us about your place</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Library / Business Name *</Label>
                  <Input placeholder="e.g. StudyZone Library" value={name} onChange={(e) => setName(e.target.value)} className="h-11 mt-1" />
                </div>
                <div>
                  <Label>Your @handle</Label>
                  <div className="relative mt-1">
                    <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="yourname"
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
                      className="h-11 pl-9"
                      maxLength={20}
                    />
                  </div>
                  <p className="text-[10px] mt-1">
                    {usernameStatus === 'checking' && <span className="text-muted-foreground">Checking…</span>}
                    {usernameStatus === 'available' && adminUsername && <span className="text-green-600">✓ Available</span>}
                    {usernameStatus === 'taken' && <span className="text-destructive">✗ Already taken</span>}
                    {usernameStatus === 'invalid' && <span className="text-destructive">3-20 chars, letters/numbers/_ only</span>}
                    {usernameStatus === 'idle' && <span className="text-muted-foreground">Personal handle — used across Navadhyay</span>}
                  </p>
                </div>
                <div>
                  <Label>Tagline</Label>
                  <Input placeholder="One-liner about your place" value={tagline} onChange={(e) => setTagline(e.target.value)} className="h-11 mt-1" maxLength={120} />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea placeholder="Tell students what makes you special..." value={about} onChange={(e) => setAbout(e.target.value)} className="mt-1 min-h-[90px]" />
                </div>
                <div>
                  <Label>Business Type *</Label>
                  <div className="grid grid-cols-2 gap-2 mt-1.5">
                    {businessTypes.map(({ value, label, icon: Icon }) => (
                      <button key={value} type="button" onClick={() => setSelectedType(value)}
                        className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all ${selectedType === value ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/30'}`}>
                        <Icon className={`w-4 h-4 ${selectedType === value ? 'text-accent' : 'text-muted-foreground'}`} />
                        <span className="text-sm font-medium">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2 — Facilities & Pricing */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Facilities & Pricing</CardTitle>
                <p className="text-xs text-muted-foreground">AC, Non-AC, Fan, WiFi, books — add anything with quantity & price.</p>
              </CardHeader>
              <CardContent>
                <FacilitiesEditor value={facilities} onChange={setFacilities} />
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3 — Contact & Address */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4 text-accent" /> Contact & Address</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Contact Number *</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input type="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11 pl-9" />
                  </div>
                </div>
                <div>
                  <Label>WhatsApp Number</Label>
                  <div className="relative mt-1">
                    <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input type="tel" placeholder="Same as contact, or different" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="h-11 pl-9" />
                  </div>
                </div>
                <div>
                  <Label>Full Address *</Label>
                  <Textarea placeholder="House/Building, Street" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Area / Mohalla</Label><Input placeholder="Boring Road" value={area} onChange={(e) => setArea(e.target.value)} className="h-11 mt-1" /></div>
                  <div><Label>Pin Code</Label><Input placeholder="800001" maxLength={6} value={pinCode} onChange={(e) => setPinCode(e.target.value)} className="h-11 mt-1" /></div>
                </div>
                <div><Label>City *</Label><Input placeholder="Patna" value={city} onChange={(e) => setCity(e.target.value)} className="h-11 mt-1" /></div>
                <div>
                  <Label>Pin your exact location on map</Label>
                  <p className="text-[10px] text-muted-foreground mt-0.5 mb-2">Drag the pin or tap on the map to mark where students should come.</p>
                  <PinPickerMap value={coords} onChange={setCoords} height={260} />
                </div>
                <div>
                  <Label>Google Maps Link (optional)</Label>
                  <Input placeholder="https://maps.google.com/..." value={googleMapsLink} onChange={(e) => setGoogleMapsLink(e.target.value)} className="h-11 mt-1" />
                  <p className="text-[10px] text-muted-foreground mt-1">Optional — auto-built from the pin above.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 4 — Photos */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Camera className="w-4 h-4 text-accent" /> Logo & Photos</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <Label>Logo</Label>
                  <div className="flex items-center gap-3 mt-1.5">
                    <label className="w-20 h-20 rounded-xl bg-muted flex items-center justify-center cursor-pointer hover:bg-muted/80 transition-colors overflow-hidden border-2 border-dashed border-border shrink-0 relative">
                      {logoBlob ? (
                        <img src={URL.createObjectURL(logoBlob)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-6 h-6 text-muted-foreground" />
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePickFile('logo', e.target.files?.[0] || null)} />
                    </label>
                    <div>
                      <p className="text-xs font-medium">Square logo (auto-cropped)</p>
                      <p className="text-[10px] text-muted-foreground">Optional · tap to upload & crop</p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label>Showcase Photos (up to 3)</Label>
                    <span className="text-[10px] text-muted-foreground">{photoBlobs.length}/3</span>
                  </div>
                  {photoBlobs.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {photoBlobs.map((b, idx) => (
                        <div key={idx} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-border bg-muted">
                          <img src={URL.createObjectURL(b)} alt={`p${idx}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setPhotoBlobs(photoBlobs.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {photoBlobs.length < 3 && (
                    <label className="flex flex-col items-center gap-2 mt-2 p-5 border-2 border-dashed rounded-lg cursor-pointer hover:border-accent transition-colors">
                      <ImagePlus className="w-7 h-7 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {photoBlobs.length === 0 ? 'Tap to add photos (crop before save)' : `Add ${3 - photoBlobs.length} more`}
                      </span>
                      <input type="file" accept="image/*" onChange={(e) => handlePickFile('photo', e.target.files?.[0] || null)} className="hidden" />
                    </label>
                  )}
                  <p className="text-[10px] text-muted-foreground mt-1.5">You can add or change photos later from Settings.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 5 — Congratulations + Subscription prompt */}
        {step === 4 && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
            <Card className="border-0 shadow-xl overflow-hidden">
              <div className="bg-gradient-to-br from-accent/10 via-background to-primary/5 p-6 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 mx-auto rounded-full bg-green-500/15 flex items-center justify-center mb-4"
                >
                  <CheckCircle2 className="w-12 h-12 text-green-500" />
                </motion.div>
                <h2 className="text-2xl font-bold text-foreground mb-1">Congratulations, {name}! 🎉</h2>
                <p className="text-sm text-muted-foreground">
                  Your {typeLabel.toLowerCase()} is live on Navadhyay. Students can now discover you.
                </p>
              </div>

              <CardContent className="p-5">
                <div className="rounded-2xl border-2 border-accent/30 bg-gradient-to-br from-card to-accent/5 p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 bg-accent text-accent-foreground text-[10px] font-bold px-3 py-1 rounded-bl-lg">
                    LAUNCH OFFER
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Crown className="w-5 h-5 text-accent" />
                    <h3 className="font-bold text-foreground">Admin / Owner Plan</h3>
                  </div>
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-3xl font-black text-foreground">₹99</span>
                    <span className="text-sm text-muted-foreground">/month</span>
                  </div>
                  <div className="inline-block px-2.5 py-0.5 rounded-full bg-green-500/10 text-green-600 text-[11px] font-semibold mb-3">
                    🎁 First 3 months FREE
                  </div>
                  <ul className="space-y-1.5 mb-4">
                    {['Unlimited students & seats', 'Billing, attendance & QR system', 'Analytics Pro dashboard', 'Priority support'].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-foreground">
                        <Check className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="w-full h-11 bg-accent hover:bg-accent/90 text-accent-foreground font-bold"
                    onClick={() => navigate('/admin/subscription', { replace: true })}
                  >
                    Start 3-Month Free Trial
                  </Button>
                  <p className="text-[10px] text-muted-foreground text-center mt-2">
                    No charge for 90 days. Cancel anytime.
                  </p>
                </div>

                <Button
                  variant="ghost"
                  className="w-full h-11 mt-3 text-muted-foreground"
                  onClick={() => navigate('/dashboard', { replace: true })}
                >
                  Skip for now → Go to Dashboard
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Navigation — hide on final congrats step */}
        {step < 4 && (
          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)} className="h-12 flex-1">
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
            )}
            {step < 3 ? (
              <Button onClick={() => canNext() && setStep(step + 1)} disabled={!canNext()} className="h-12 flex-1">
                Next <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} className="h-12 flex-1" disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Complete Setup'}
              </Button>
            )}
          </div>
        )}
      </div>

      <ImageCropDialog
        open={!!pendingFile}
        file={pendingFile}
        aspect={cropMode === 'logo' ? 1 : 4 / 3}
        onClose={() => setPendingFile(null)}
        onCropped={handleCropped}
        title={cropMode === 'logo' ? 'Crop your logo' : 'Crop photo'}
      />
    </div>
  );
};

export default Onboarding;
