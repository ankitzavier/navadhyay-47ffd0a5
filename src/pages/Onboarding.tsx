import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { BookOpen, MapPin, Armchair, Clock, IndianRupee, ImagePlus, ArrowRight, ArrowLeft, Loader2, Tag, GraduationCap, Building2, Home, School, Sparkles, Wind, Wifi, Car, Camera, Utensils, Users as UsersIcon, AtSign } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';

const businessTypes = [
  { value: 'library', label: 'Library', icon: BookOpen, desc: 'Reading & study space' },
  { value: 'hostel', label: 'Hostel', icon: Building2, desc: 'Student accommodation' },
  { value: 'pg', label: 'PG / Rooms', icon: Home, desc: 'Paying guest rooms' },
  { value: 'coaching', label: 'Coaching Center', icon: GraduationCap, desc: 'Tutoring & classes' },
  { value: 'school', label: 'School', icon: School, desc: 'Educational institution' },
];

const Onboarding = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState('library');
  const [form, setForm] = useState({
    name: '',
    description: '',
    about: '',
    address: '',
    pin_code: '',
    area: '',
    mohalla: '',
    city: '',
    contact_phone: '',
    total_seats: 20,
    pricing_model: 'monthly' as 'hourly' | 'monthly' | 'both',
    hourly_rate: 0,
    monthly_rate: 0,
    opening_time: '06:00',
    closing_time: '22:00',
    discount_info: { type: '', value: '' },
    owner_name: '',
    has_ac: false,
    is_24_hours: false,
    has_wifi: true,
    has_parking: false,
    special_features: '',
    unique_point: '',
    google_maps_link: '',
    subjects: '', // comma-separated for coaching
    batches: '', // comma-separated for coaching
    classes: '', // coaching: 6th-12th / Drop / UG
    streams: '', // coaching: Sci/Com/Arts
    // Hostel/PG fields
    room_types: '', // Single, Double, Triple (comma-separated)
    rent_per_month: 0,
    gender_preference: 'co-ed' as 'boys' | 'girls' | 'co-ed',
    mess_included: false,
    food_included: false,
    curfew_time: '',
    sharing_type: 'single', // for PG
    room_count: 0, // for PG
  });
  const [images, setImages] = useState<File[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [adminUsername, setAdminUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');

  // Pre-fill from existing profile so admin doesn't re-type their address/contact.
  // Only pre-fills empty local fields so we never clobber what the user just typed.
  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      owner_name: f.owner_name || (profile as any).display_name || '',
      city: f.city || (profile as any).city || '',
      pin_code: f.pin_code || (profile as any).pin_code || '',
      area: f.area || (profile as any).area || '',
      mohalla: f.mohalla || (profile as any).mohalla || '',
    }));
    if (!adminUsername && (profile as any)?.username) {
      setAdminUsername(((profile as any).username || '').toLowerCase());
    }
  }, [profile]);

  // Live username availability
  useEffect(() => {
    const handle = adminUsername.replace(/^@/, '').trim().toLowerCase();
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
  }, [adminUsername, profile, user]);

  const updateForm = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files);
    const valid: File[] = [];
    for (const f of incoming) {
      if (!f.type.startsWith('image/')) { toast.error(`${f.name}: only image files allowed`); continue; }
      if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name}: max 5MB per image`); continue; }
      valid.push(f);
    }
    const next = [...images, ...valid].slice(0, 3);
    setImages(next);
    e.target.value = '';
  };
  const removeImage = (idx: number) => setImages(images.filter((_, i) => i !== idx));

  const needsSeats = ['library', 'coaching'].includes(selectedType);
  const needsHourlyRate = ['library'].includes(selectedType);
  const typeLabel = businessTypes.find(b => b.value === selectedType)?.label || 'Business';

  const handleSubmit = async () => {
    if (!user) return;
    if (!form.name.trim()) { toast.error(`${typeLabel} name is required`); return; }
    setLoading(true);
    try {
      const imageUrls: string[] = [];
      for (const file of images) {
        const ext = file.name.split('.').pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('library-images').upload(path, file);
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from('library-images').getPublicUrl(path);
          imageUrls.push(urlData.publicUrl);
        }
      }

      let logoUrl: string | null = null;
      if (logoFile) {
        const ext = logoFile.name.split('.').pop();
        const logoPath = `logos/${user.id}/${Date.now()}.${ext}`;
        const { error: logoErr } = await supabase.storage.from('library-images').upload(logoPath, logoFile);
        if (!logoErr) {
          const { data: logoData } = supabase.storage.from('library-images').getPublicUrl(logoPath);
          logoUrl = logoData.publicUrl;
        }
      }

      const descParts = [form.description];
      if (form.has_ac) descParts.push('AC Available');
      if (form.has_wifi) descParts.push('Free WiFi');
      if (form.has_parking) descParts.push('Parking');
      if (form.special_features) descParts.push(form.special_features);
      if (form.unique_point) descParts.push(`Unique: ${form.unique_point}`);

      const { data: createdLibrary, error } = await supabase.from('libraries').insert({
        admin_id: user.id,
        name: form.name,
        about: form.about || null,
        description: form.description || null,
        address: form.address,
        pin_code: form.pin_code || null,
        area: form.area || null,
        city: form.city || null,
        contact_phone: form.contact_phone || null,
        total_seats: needsSeats ? form.total_seats : 0,
        pricing_model: form.pricing_model,
        hourly_rate: form.hourly_rate,
        monthly_rate: form.monthly_rate,
        opening_time: form.is_24_hours ? '00:00' : form.opening_time,
        closing_time: form.is_24_hours ? '23:59' : form.closing_time,
        images: imageUrls,
        discount_info: form.discount_info.type ? form.discount_info : {},
        business_type: selectedType,
        google_maps_link: form.google_maps_link || null,
        logo_url: logoUrl,
        subjects: selectedType === 'coaching' && form.subjects
          ? form.subjects.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        batches: selectedType === 'coaching' && form.batches
          ? form.batches.split(',').map(s => ({ name: s.trim() })).filter(b => b.name)
          : [],
        classes: ['coaching', 'school'].includes(selectedType) && form.classes
          ? form.classes.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        streams: selectedType === 'coaching' && form.streams
          ? form.streams.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      } as any).select('*').single();
      if (error) throw error;

      // For hostel/PG also create a row in their dedicated table for marketplace listing
      if (selectedType === 'hostel') {
        await supabase.from('hostels').insert({
          owner_id: user.id,
          name: form.name,
          address: form.address,
          city: form.city,
          rent: form.rent_per_month,
          contact_phone: form.contact_phone || null,
          images: imageUrls,
          amenities: [
            ...(form.has_ac ? ['AC'] : []),
            ...(form.has_wifi ? ['WiFi'] : []),
            ...(form.has_parking ? ['Parking'] : []),
            ...(form.mess_included ? ['Mess/Food'] : []),
            ...(form.room_types ? form.room_types.split(',').map(s => `${s.trim()} room`) : []),
            `${form.gender_preference}`,
          ].filter(Boolean),
        } as any);
      } else if (selectedType === 'pg') {
        await supabase.from('pgs').insert({
          owner_id: user.id,
          name: form.name,
          address: form.address,
          city: form.city,
          rent: form.rent_per_month,
          contact_phone: form.contact_phone || null,
          images: imageUrls,
          amenities: [
            ...(form.has_ac ? ['AC'] : []),
            ...(form.has_wifi ? ['WiFi'] : []),
            ...(form.has_parking ? ['Parking'] : []),
            ...(form.food_included ? ['Food included'] : []),
            `${form.sharing_type} sharing`,
            `${form.gender_preference}`,
          ].filter(Boolean),
        } as any);
      }

      if (needsSeats && form.total_seats > 0 && createdLibrary) {
        const seats = Array.from({ length: form.total_seats }, (_, i) => ({ library_id: createdLibrary.id, seat_number: i + 1 }));
        const { error: seatsError } = await supabase.from('seats').insert(seats);
        if (seatsError) throw seatsError;
      }

      // Mark onboarding complete + sync key address fields back to profile
      const cleanUsername = adminUsername.replace(/^@/, '').trim().toLowerCase() || null;
      const profileUpdate: any = {
        onboarding_complete: true,
        display_name: form.owner_name || (profile as any)?.display_name || null,
        city: form.city || null,
        pin_code: form.pin_code || null,
        area: form.area || null,
        mohalla: form.mohalla || null,
      };
      if (cleanUsername && usernameStatus !== 'taken' && usernameStatus !== 'invalid') {
        profileUpdate.username = cleanUsername;
      }
      await supabase.from('profiles').update(profileUpdate).eq('user_id', user.id);
      await refreshProfile();
      queryClient.setQueryData(['library', user.id], createdLibrary);
      await queryClient.invalidateQueries({ queryKey: ['library', user.id] });
      // Small delay to ensure cache is settled before navigation
      await new Promise(r => setTimeout(r, 300));
      toast.success(`${typeLabel} setup complete!`);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 4;

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        {/* Progress */}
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
            <h1 className="text-xl font-bold text-foreground">{step === 0 ? 'Choose Your Business' : `Setup Your ${typeLabel}`}</h1>
            <p className="text-sm text-muted-foreground">Step {step + 1} of {totalSteps}</p>
          </div>
        </div>

        {/* Step 0: Business Type */}
        {step === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base">What type of business do you run?</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {businessTypes.map(({ value, label, icon: Icon, desc }) => (
                  <button key={value} onClick={() => setSelectedType(value)}
                    className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${selectedType === value ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/30'}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedType === value ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 1: Name, Title & Description */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Sparkles className="w-4 h-4 text-accent" /> {typeLabel} Identity</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {/* Logo Upload */}
                <div>
                  <Label>Logo (optional)</Label>
                  <div className="flex items-center gap-3 mt-1">
                    <label className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center cursor-pointer hover:bg-muted/80 transition-colors overflow-hidden border-2 border-dashed border-border shrink-0">
                      {logoFile ? (
                        <img src={URL.createObjectURL(logoFile)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-5 h-5 text-muted-foreground" />
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
                    </label>
                    <p className="text-xs text-muted-foreground">Upload your {typeLabel.toLowerCase()}'s logo</p>
                  </div>
                </div>
                <div><Label>{typeLabel} Name *</Label><Input placeholder={`e.g., StudyZone ${typeLabel}`} value={form.name} onChange={(e) => updateForm('name', e.target.value)} className="h-11 mt-1" /></div>
                <div><Label>Owner / Manager Name</Label><Input placeholder="Your name" value={form.owner_name} onChange={(e) => updateForm('owner_name', e.target.value)} className="h-11 mt-1" /></div>
                <div>
                  <Label>Your @username (personal handle)</Label>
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
                    {usernameStatus === 'available' && adminUsername && <span className="text-green-600">✓ Available — navadhyay.app/u/{adminUsername}</span>}
                    {usernameStatus === 'taken' && <span className="text-destructive">✗ Already taken</span>}
                    {usernameStatus === 'invalid' && <span className="text-destructive">3-20 chars, letters/numbers/underscore only</span>}
                    {usernameStatus === 'idle' && <span className="text-muted-foreground">Public profile: navadhyay.app/u/yourname</span>}
                  </p>
                </div>
                <div><Label>Contact Phone</Label><Input type="tel" placeholder="+91 98765 43210" value={form.contact_phone} onChange={(e) => updateForm('contact_phone', e.target.value)} className="h-11 mt-1" /></div>
                <div><Label>Short Tagline</Label><Input placeholder={`Brief tagline about your ${typeLabel.toLowerCase()}`} value={form.description} onChange={(e) => updateForm('description', e.target.value)} className="h-11 mt-1" /></div>
                <div><Label>About — Full Description</Label><Textarea placeholder={`Tell students everything about your ${typeLabel.toLowerCase()}: history, vision, what's special...`} value={form.about} onChange={(e) => updateForm('about', e.target.value)} className="mt-1 min-h-[100px]" /></div>
                {selectedType === 'coaching' && (
                  <>
                    <div><Label>Subjects (comma-separated)</Label><Input placeholder="Math, Physics, Chemistry" value={form.subjects} onChange={(e) => updateForm('subjects', e.target.value)} className="h-11 mt-1" /></div>
                    <div><Label>Batches (comma-separated)</Label><Input placeholder="Morning, Evening, Weekend" value={form.batches} onChange={(e) => updateForm('batches', e.target.value)} className="h-11 mt-1" /></div>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 2: Type-specific Details & Features */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-accent" /> {typeLabel} Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* ── LIBRARY-specific ── */}
                {selectedType === 'library' && (
                  <>
                    <div><Label>Total Seats</Label><Input type="number" placeholder="20" value={form.total_seats} onChange={(e) => updateForm('total_seats', parseInt(e.target.value) || 0)} className="h-11 mt-1" min={1} /></div>
                    <div>
                      <Label>Pricing Model</Label>
                      <Select value={form.pricing_model} onValueChange={(v: any) => updateForm('pricing_model', v)}>
                        <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hourly">Hourly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="both">Both</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {(form.pricing_model === 'hourly' || form.pricing_model === 'both') && (
                      <div><Label>Hourly Rate (₹)</Label><Input type="number" placeholder="50" value={form.hourly_rate || ''} onChange={(e) => updateForm('hourly_rate', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
                    )}
                    {(form.pricing_model === 'monthly' || form.pricing_model === 'both') && (
                      <div><Label>Monthly Rate (₹)</Label><Input type="number" placeholder="1500" value={form.monthly_rate || ''} onChange={(e) => updateForm('monthly_rate', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
                    )}
                  </>
                )}

                {/* ── COACHING-specific ── */}
                {selectedType === 'coaching' && (
                  <>
                    <div><Label>Total Seats / Capacity</Label><Input type="number" placeholder="40" value={form.total_seats} onChange={(e) => updateForm('total_seats', parseInt(e.target.value) || 0)} className="h-11 mt-1" min={1} /></div>
                    <div><Label>Classes (comma-separated)</Label><Input placeholder="6th, 7th, 8th, 9th, 10th, 11th, 12th, Drop, UG" value={form.classes} onChange={(e) => updateForm('classes', e.target.value)} className="h-11 mt-1" /></div>
                    <div><Label>Streams (comma-separated)</Label><Input placeholder="Science, Commerce, Arts" value={form.streams} onChange={(e) => updateForm('streams', e.target.value)} className="h-11 mt-1" /></div>
                    <div><Label>Monthly Fee per Batch (₹)</Label><Input type="number" placeholder="2500" value={form.monthly_rate || ''} onChange={(e) => updateForm('monthly_rate', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
                  </>
                )}

                {/* ── HOSTEL-specific ── */}
                {selectedType === 'hostel' && (
                  <>
                    <div><Label>Room Types (comma-separated)</Label><Input placeholder="Single, Double, Triple" value={form.room_types} onChange={(e) => updateForm('room_types', e.target.value)} className="h-11 mt-1" /></div>
                    <div><Label>Rent per Month (₹)</Label><Input type="number" placeholder="6000" value={form.rent_per_month || ''} onChange={(e) => updateForm('rent_per_month', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
                    <div>
                      <Label>Gender Preference</Label>
                      <Select value={form.gender_preference} onValueChange={(v: any) => updateForm('gender_preference', v)}>
                        <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="boys">Boys only</SelectItem>
                          <SelectItem value="girls">Girls only</SelectItem>
                          <SelectItem value="co-ed">Co-ed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                      <div className="flex items-center gap-2"><Utensils className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">Mess / Food Included</span></div>
                      <Switch checked={form.mess_included} onCheckedChange={(v) => updateForm('mess_included', v)} />
                    </div>
                    <div><Label>Curfew Time (optional)</Label><Input type="time" value={form.curfew_time} onChange={(e) => updateForm('curfew_time', e.target.value)} className="h-11 mt-1" /></div>
                  </>
                )}

                {/* ── PG-specific ── */}
                {selectedType === 'pg' && (
                  <>
                    <div><Label>Number of Rooms</Label><Input type="number" placeholder="10" value={form.room_count || ''} onChange={(e) => updateForm('room_count', parseInt(e.target.value) || 0)} className="h-11 mt-1" min={1} /></div>
                    <div><Label>Rent per Month (₹)</Label><Input type="number" placeholder="5000" value={form.rent_per_month || ''} onChange={(e) => updateForm('rent_per_month', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
                    <div>
                      <Label>Sharing Type</Label>
                      <Select value={form.sharing_type} onValueChange={(v: any) => updateForm('sharing_type', v)}>
                        <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single Sharing</SelectItem>
                          <SelectItem value="double">Double Sharing</SelectItem>
                          <SelectItem value="triple">Triple Sharing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Gender Preference</Label>
                      <Select value={form.gender_preference} onValueChange={(v: any) => updateForm('gender_preference', v)}>
                        <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="boys">Boys only</SelectItem>
                          <SelectItem value="girls">Girls only</SelectItem>
                          <SelectItem value="co-ed">Co-ed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                      <div className="flex items-center gap-2"><Utensils className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">Food Included</span></div>
                      <Switch checked={form.food_included} onCheckedChange={(v) => updateForm('food_included', v)} />
                    </div>
                  </>
                )}

                {/* ── SCHOOL-specific (simple) ── */}
                {selectedType === 'school' && (
                  <>
                    <div><Label>Total Capacity</Label><Input type="number" placeholder="500" value={form.total_seats} onChange={(e) => updateForm('total_seats', parseInt(e.target.value) || 0)} className="h-11 mt-1" min={1} /></div>
                    <div><Label>Classes (comma-separated)</Label><Input placeholder="Nursery, KG, 1st-12th" value={form.classes} onChange={(e) => updateForm('classes', e.target.value)} className="h-11 mt-1" /></div>
                  </>
                )}

                {/* Common feature toggles for all types */}
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Facilities</p>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2"><Wind className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">AC Available</span></div>
                    <Switch checked={form.has_ac} onCheckedChange={(v) => updateForm('has_ac', v)} />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">24 Hours Open</span></div>
                    <Switch checked={form.is_24_hours} onCheckedChange={(v) => updateForm('is_24_hours', v)} />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2"><Wifi className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">Free WiFi</span></div>
                    <Switch checked={form.has_wifi} onCheckedChange={(v) => updateForm('has_wifi', v)} />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2"><Car className="w-4 h-4 text-accent" /><span className="text-sm text-foreground">Parking</span></div>
                    <Switch checked={form.has_parking} onCheckedChange={(v) => updateForm('has_parking', v)} />
                  </div>
                </div>

                <div><Label>Special Features</Label><Input placeholder="e.g., Power backup, Locker facility" value={form.special_features} onChange={(e) => updateForm('special_features', e.target.value)} className="h-11 mt-1" /></div>
                <div><Label>What makes your {typeLabel.toLowerCase()} unique? ✨</Label><Textarea placeholder="One thing that sets you apart from others..." value={form.unique_point} onChange={(e) => updateForm('unique_point', e.target.value)} className="mt-1" /></div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Step 3: Address, Photos, Timing, Discounts */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-lg">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4 text-accent" /> Location, Photos & Offers</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div><Label>Full Address *</Label><Textarea placeholder="House/Building, Street" value={form.address} onChange={(e) => updateForm('address', e.target.value)} className="mt-1" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Pin Code *</Label><Input placeholder="110001" maxLength={6} value={form.pin_code} onChange={(e) => updateForm('pin_code', e.target.value)} className="h-11 mt-1" /></div>
                  <div><Label>Area / Locality</Label><Input placeholder="Connaught Place" value={form.area} onChange={(e) => updateForm('area', e.target.value)} className="h-11 mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>City *</Label><Input placeholder="New Delhi" value={form.city} onChange={(e) => updateForm('city', e.target.value)} className="h-11 mt-1" /></div>
                  <div><Label>Mohalla</Label><Input placeholder="e.g. Boring Road" value={form.mohalla} onChange={(e) => updateForm('mohalla', e.target.value)} className="h-11 mt-1" /></div>
                </div>
                <div><Label>Google Maps Link</Label><Input placeholder="https://maps.google.com/..." value={form.google_maps_link} onChange={(e) => updateForm('google_maps_link', e.target.value)} className="h-11 mt-1" /></div>

                {!form.is_24_hours && (
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Opening Time</Label><Input type="time" value={form.opening_time} onChange={(e) => updateForm('opening_time', e.target.value)} className="h-11 mt-1" /></div>
                    <div><Label>Closing Time</Label><Input type="time" value={form.closing_time} onChange={(e) => updateForm('closing_time', e.target.value)} className="h-11 mt-1" /></div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <Label>Photos (1–3 recommended)</Label>
                    <span className="text-[10px] text-muted-foreground">{images.length}/3 · optional</span>
                  </div>
                  {images.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {images.map((file, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted">
                          <img src={URL.createObjectURL(file)} alt={`preview-${idx}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white text-xs font-bold flex items-center justify-center hover:bg-black"
                            aria-label="Remove image"
                          >×</button>
                        </div>
                      ))}
                    </div>
                  )}
                  {images.length < 3 && (
                    <label className="flex flex-col items-center gap-2 mt-2 p-5 border-2 border-dashed rounded-lg cursor-pointer hover:border-accent transition-colors">
                      <ImagePlus className="w-7 h-7 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {images.length === 0 ? 'Tap to add photos (max 5MB each)' : `Add ${3 - images.length} more`}
                      </span>
                      <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                    </label>
                  )}
                  <p className="text-[10px] text-muted-foreground mt-1.5">You can skip — add photos later from settings.</p>
                </div>

                <div className="border-t border-border pt-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Offers & Discounts (Optional)</p>
                  <div>
                    <Label>Discount Type</Label>
                    <Select value={form.discount_info.type} onValueChange={(v) => updateForm('discount_info', { ...form.discount_info, type: v })}>
                      <SelectTrigger className="h-11 mt-1"><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage Off</SelectItem>
                        <SelectItem value="flat">Flat Discount</SelectItem>
                        <SelectItem value="trial">Free Trial Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {form.discount_info.type && (
                    <div className="mt-3"><Label>Value</Label><Input placeholder="e.g., 10" value={form.discount_info.value} onChange={(e) => updateForm('discount_info', { ...form.discount_info, value: e.target.value })} className="h-11 mt-1" /></div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 mt-6">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep(step - 1)} className="h-12 flex-1">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
          )}
          {step < totalSteps - 1 ? (
            <Button onClick={() => setStep(step + 1)} className="h-12 flex-1">
              Next <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} className="h-12 flex-1" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Complete Setup'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
