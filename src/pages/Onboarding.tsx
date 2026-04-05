import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, MapPin, Armchair, Clock, IndianRupee, ImagePlus, ArrowRight, ArrowLeft, Loader2, Tag, GraduationCap, Building2, Home, School } from 'lucide-react';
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0); // Start at 0 for business type selection
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState('library');
  const [form, setForm] = useState({
    name: '',
    address: '',
    total_seats: 20,
    pricing_model: 'monthly' as 'hourly' | 'monthly' | 'both',
    hourly_rate: 0,
    monthly_rate: 0,
    opening_time: '06:00',
    closing_time: '22:00',
    discount_info: { type: '', value: '' },
  });
  const [images, setImages] = useState<File[]>([]);

  const updateForm = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setImages(Array.from(e.target.files).slice(0, 3));
  };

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

      const { error } = await supabase.from('libraries').insert({
        admin_id: user.id,
        name: form.name,
        address: form.address,
        total_seats: needsSeats ? form.total_seats : 0,
        pricing_model: form.pricing_model,
        hourly_rate: form.hourly_rate,
        monthly_rate: form.monthly_rate,
        opening_time: form.opening_time,
        closing_time: form.closing_time,
        images: imageUrls,
        discount_info: form.discount_info.type ? form.discount_info : {},
        business_type: selectedType,
      } as any);
      if (error) throw error;

      if (needsSeats && form.total_seats > 0) {
        const { data: library } = await supabase.from('libraries').select('id').eq('admin_id', user.id).single();
        if (library) {
          const seats = Array.from({ length: form.total_seats }, (_, i) => ({ library_id: library.id, seat_number: i + 1 }));
          await supabase.from('seats').insert(seats);
        }
      }

      await queryClient.invalidateQueries({ queryKey: ['library'] });
      toast.success(`${typeLabel} setup complete!`);
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 5; // 0: type, 1: details, 2: pricing, 3: timings, 4: discounts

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

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <Card className="border-0 shadow-lg">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4 text-accent" /> {typeLabel} Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>{typeLabel} Name *</Label><Input placeholder={`e.g., StudyZone ${typeLabel}`} value={form.name} onChange={(e) => updateForm('name', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Address</Label><Input placeholder="Full address" value={form.address} onChange={(e) => updateForm('address', e.target.value)} className="h-11 mt-1" /></div>
              {needsSeats && (
                <div><Label>Total Seats</Label><Input type="number" placeholder="20" value={form.total_seats} onChange={(e) => updateForm('total_seats', parseInt(e.target.value) || 0)} className="h-11 mt-1" min={1} /></div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 2: Pricing */}
        {step === 2 && (
          <Card className="border-0 shadow-lg">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><IndianRupee className="w-4 h-4 text-accent" /> Pricing</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Pricing Model</Label>
                <Select value={form.pricing_model} onValueChange={(v: any) => updateForm('pricing_model', v)}>
                  <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {needsHourlyRate && <SelectItem value="hourly">Hourly</SelectItem>}
                    <SelectItem value="monthly">Monthly</SelectItem>
                    {needsHourlyRate && <SelectItem value="both">Both</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              {needsHourlyRate && (form.pricing_model === 'hourly' || form.pricing_model === 'both') && (
                <div><Label>Hourly Rate (₹)</Label><Input type="number" placeholder="50" value={form.hourly_rate || ''} onChange={(e) => updateForm('hourly_rate', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
              )}
              {(form.pricing_model === 'monthly' || form.pricing_model === 'both') && (
                <div><Label>Monthly Rate (₹)</Label><Input type="number" placeholder="1500" value={form.monthly_rate || ''} onChange={(e) => updateForm('monthly_rate', parseFloat(e.target.value) || 0)} className="h-11 mt-1" /></div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Timings & Images */}
        {step === 3 && (
          <Card className="border-0 shadow-lg">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4 text-accent" /> Timings & Photos</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Opening Time</Label><Input type="time" value={form.opening_time} onChange={(e) => updateForm('opening_time', e.target.value)} className="h-11 mt-1" /></div>
                <div><Label>Closing Time</Label><Input type="time" value={form.closing_time} onChange={(e) => updateForm('closing_time', e.target.value)} className="h-11 mt-1" /></div>
              </div>
              <div>
                <Label>Photos (up to 3)</Label>
                <label className="flex flex-col items-center gap-2 mt-1 p-6 border-2 border-dashed rounded-lg cursor-pointer hover:border-accent transition-colors">
                  <ImagePlus className="w-8 h-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{images.length > 0 ? `${images.length} file(s) selected` : 'Click to upload'}</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Discounts */}
        {step === 4 && (
          <Card className="border-0 shadow-lg">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Tag className="w-4 h-4 text-accent" /> Offers & Discounts (Optional)</CardTitle></CardHeader>
            <CardContent className="space-y-4">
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
              <div><Label>Value</Label><Input placeholder="e.g., 10" value={form.discount_info.value} onChange={(e) => updateForm('discount_info', { ...form.discount_info, value: e.target.value })} className="h-11 mt-1" /></div>
              <p className="text-xs text-muted-foreground">You can skip this and set up offers later.</p>
            </CardContent>
          </Card>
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
