import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, Loader2, Upload, X, Lock, MessageCircle, MapPin, CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { burstConfetti } from '@/lib/confetti';

type Category = { value: string; label: string; emoji: string; placeholder: string };

const CATEGORIES: Category[] = [
  { value: 'notes_books', label: 'Book / Notes', emoji: '📚', placeholder: 'e.g. Class 12 Physics NCERT (good condition)' },
  { value: 'room_rent', label: 'Room / Roommate', emoji: '🪑', placeholder: 'e.g. 1 seat in 2BHK near campus' },
  { value: 'home_tuition', label: 'Tuition / Service', emoji: '🎓', placeholder: 'e.g. Maths home tuition (10th–12th)' },
  { value: 'coaching', label: 'Coaching Center', emoji: '🏫', placeholder: 'e.g. JEE coaching — small batch, weekend tests' },
  { value: 'find_partner', label: 'Find study partner', emoji: '🤝', placeholder: 'e.g. UPSC partner — daily 6 hr at library' },
];

const screen = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { type: 'spring' as const, stiffness: 260, damping: 26 },
};

const CreateListingWizard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [step, setStep] = useState(0);
  const [posting, setPosting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [form, setForm] = useState({
    type: '',
    title: '',
    price: '',
    description: '',
    image_urls: [] as string[],
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
    area: (profile as any)?.area || '',
    address: '',
    contact: '',
    hide_address: true,
    hide_contact: true,
  });

  const total = 4;
  const update = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const next = () => setStep((s) => Math.min(s + 1, total - 1));
  const back = () => (step === 0 ? navigate(-1) : setStep((s) => s - 1));

  const cat = CATEGORIES.find((c) => c.value === form.type);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !user) return;
    if (form.image_urls.length >= 3) { toast.error('Max 3 photos'); return; }
    setUploading(true);
    try {
      const remaining = 3 - form.image_urls.length;
      const slice = files.slice(0, remaining);
      const uploaded: string[] = [];
      for (const file of slice) {
        const ext = file.name.split('.').pop();
        const path = `listings/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error } = await supabase.storage.from('library-images').upload(path, file);
        if (error) throw error;
        const { data } = supabase.storage.from('library-images').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      setForm((f) => ({ ...f, image_urls: [...f.image_urls, ...uploaded] }));
      toast.success(`${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} added ✨`);
    } catch {
      toast.error('Upload failed');
    }
    setUploading(false);
    e.target.value = '';
  };

  const removePhoto = (idx: number) => {
    setForm((f) => ({ ...f, image_urls: f.image_urls.filter((_, i) => i !== idx) }));
  };

  const aiAutofill = async () => {
    if (!form.image_urls[0]) { toast.error('Add a photo first'); return; }
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-listing-helper', {
        body: { image_url: form.image_urls[0] },
      });
      if (error) throw error;
      if (data?.title) update('title', data.title);
      if (data?.description) update('description', data.description);
      if (data?.suggested_category && CATEGORIES.find(c => c.value === data.suggested_category)) {
        update('type', data.suggested_category);
      }
      toast.success('AI ne dekha — ye details theek hain? ✨');
    } catch (err: any) {
      toast.error(err.message || 'AI helper failed');
    }
    setAiLoading(false);
  };

  const submit = async () => {
    if (!user) return;
    setPosting(true);
    try {
      const { error } = await supabase.from('listings').insert({
        user_id: user.id,
        type: form.type,
        title: form.title.trim(),
        description: form.description.trim() || null,
        price: isFree ? 0 : (form.price ? parseFloat(form.price) : null),
        contact: form.contact.trim() || null,
        city: form.city.trim() || null,
        area: form.area.trim() || null,
        pin_code: form.pin_code.trim() || null,
        address: form.address.trim() || null,
        image_url: form.image_urls[0] || null,
        image_urls: form.image_urls,
        hide_address: form.hide_address,
        hide_contact: form.hide_contact,
      } as any);
      if (error) throw error;
      burstConfetti();
      toast.success('Listing posted! 🚀');
      setTimeout(() => navigate('/student/listings'), 600);
    } catch (err: any) {
      toast.error(err.message || 'Could not post');
      setPosting(false);
    }
  };

  // Step 1: pick category
  const Step1 = (
    <motion.div key="s1" {...screen} className="flex-1 flex flex-col">
      <div className="text-5xl mb-2">🛍️</div>
      <h2 className="text-xl font-bold text-foreground">What are you listing?</h2>
      <p className="text-xs text-muted-foreground mb-4">Tap one — we'll keep it short.</p>
      <div className="grid grid-cols-2 gap-3">
        {CATEGORIES.map((c) => {
          const active = form.type === c.value;
          return (
            <button
              key={c.value}
              onClick={() => { update('type', c.value); setTimeout(next, 150); }}
              className={`p-4 rounded-2xl border-2 text-left transition-all hover:scale-[1.02] ${
                active ? 'border-accent bg-accent/10' : 'border-border'
              }`}
            >
              <div className="text-3xl mb-2">{c.emoji}</div>
              <p className="text-sm font-semibold text-foreground leading-tight">{c.label}</p>
            </button>
          );
        })}
      </div>
    </motion.div>
  );

  // Step 2: title + price + 1 line
  const Step2 = (
    <motion.div key="s2" {...screen} className="flex-1 flex flex-col">
      <div className="text-4xl mb-2">✍️</div>
      <h2 className="text-xl font-bold text-foreground">Quick details</h2>
      <p className="text-xs text-muted-foreground mb-4">Just 3 things. Promise.</p>
      <div className="space-y-4 flex-1">
        <div>
          <Label className="text-xs">Title</Label>
          <Input
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder={cat?.placeholder}
            className="mt-1 h-11"
            autoFocus
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <Label className="text-xs">Price (₹)</Label>
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
              Free <Switch checked={isFree} onCheckedChange={setIsFree} />
            </label>
          </div>
          <Input
            type="number"
            inputMode="numeric"
            value={isFree ? '' : form.price}
            onChange={(e) => update('price', e.target.value)}
            placeholder={isFree ? 'Free 🎁' : 'e.g. 250'}
            className="h-11"
            disabled={isFree}
          />
        </div>
        <div>
          <Label className="text-xs">One-line description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value.slice(0, 160))}
            placeholder="What makes it good? (max 160 chars)"
            className="mt-1 resize-none"
            rows={2}
          />
          <p className="text-[10px] text-muted-foreground text-right mt-0.5">{form.description.length}/160</p>
        </div>
      </div>
      <div className="flex gap-2 pt-3">
        <Button variant="outline" className="flex-1" onClick={back}><ArrowLeft className="w-4 h-4" /> Back</Button>
        <Button className="flex-1" onClick={next} disabled={!form.title.trim()}>Next <ArrowRight className="w-4 h-4" /></Button>
      </div>
    </motion.div>
  );

  // Step 3: photo + location + privacy
  const Step3 = (
    <motion.div key="s3" {...screen} className="flex-1 flex flex-col overflow-y-auto">
      <div className="text-4xl mb-2">📍</div>
      <h2 className="text-xl font-bold text-foreground">Photo & location</h2>
      <p className="text-xs text-muted-foreground mb-4">Photo helps you sell 3× faster. Skip if you want.</p>

      {/* Photos — up to 3 */}
      <div className="mb-3">
        <div className="grid grid-cols-3 gap-2">
          {form.image_urls.map((url, idx) => (
            <div key={idx} className="relative aspect-square">
              <img src={url} alt="" className="w-full h-full object-cover rounded-xl" />
              <button onClick={() => removePhoto(idx)} className="absolute top-1 right-1 p-1 bg-background/90 rounded-full shadow">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {form.image_urls.length < 3 && (
            <label className="aspect-square flex flex-col items-center justify-center gap-1 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50">
              {uploading ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /> : <Upload className="w-5 h-5 text-muted-foreground" />}
              <span className="text-[10px] text-muted-foreground text-center px-1">{uploading ? '...' : 'Add photo'}</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleImage} disabled={uploading} />
            </label>
          )}
        </div>
        {form.image_urls[0] && (
          <Button type="button" variant="outline" size="sm" className="w-full mt-2 gap-2 text-xs" onClick={aiAutofill} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-accent" />}
            {aiLoading ? 'AI dekh raha hai...' : 'Auto-fill title & description from photo'}
          </Button>
        )}
      </div>

      {/* Location */}
      <div className="grid grid-cols-2 gap-2 mb-2">
        <div>
          <Label className="text-xs">City</Label>
          <Input value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="Patna" className="mt-1 h-11" />
        </div>
        <div>
          <Label className="text-xs">Pin code</Label>
          <Input
            value={form.pin_code}
            onChange={(e) => update('pin_code', e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="800001"
            inputMode="numeric"
            maxLength={6}
            className="mt-1 h-11"
          />
        </div>
      </div>
      <div className="mb-2">
        <Label className="text-xs">Area / mohalla</Label>
        <Input value={form.area} onChange={(e) => update('area', e.target.value)} placeholder="Boring Road" className="mt-1 h-11" />
      </div>
      <div className="mb-4">
        <Label className="text-xs">Full address (private)</Label>
        <Textarea
          value={form.address}
          onChange={(e) => update('address', e.target.value)}
          placeholder="House no., street… (only shared if you allow)"
          className="mt-1 resize-none"
          rows={2}
        />
      </div>
      <div className="mb-4">
        <Label className="text-xs">Phone (private)</Label>
        <Input
          value={form.contact}
          onChange={(e) => update('contact', e.target.value.replace(/\D/g, '').slice(0, 10))}
          placeholder="10-digit number"
          inputMode="numeric"
          className="mt-1 h-11"
        />
      </div>

      {/* Privacy toggles */}
      <div className="rounded-2xl border border-accent/20 bg-accent/5 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-accent" />
          <p className="text-sm font-semibold text-foreground">Privacy — your safety first 💙</p>
        </div>
        <label className="flex items-start gap-3 cursor-pointer">
          <Switch checked={form.hide_address} onCheckedChange={(v) => update('hide_address', v)} className="mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-foreground">Hide my exact address</p>
            <p className="text-[11px] text-muted-foreground">Public sees only city, area & pin code.</p>
          </div>
        </label>
        <label className="flex items-start gap-3 cursor-pointer">
          <Switch checked={form.hide_contact} onCheckedChange={(v) => update('hide_contact', v)} className="mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-foreground">Hide my phone number</p>
            <p className="text-[11px] text-muted-foreground">Buyers must message you in chat first — phir tum decide karo.</p>
          </div>
        </label>
        <p className="text-[10px] text-muted-foreground italic pt-1 border-t border-accent/10">
          Note: app admins can see full info for moderation only.
        </p>
      </div>

      <div className="flex gap-2 pt-4">
        <Button variant="outline" className="flex-1" onClick={back}><ArrowLeft className="w-4 h-4" /> Back</Button>
        <Button className="flex-1" onClick={next}>Preview <ArrowRight className="w-4 h-4" /></Button>
      </div>
    </motion.div>
  );

  // Step 4: preview
  const Step4 = (
    <motion.div key="s4" {...screen} className="flex-1 flex flex-col">
      <div className="text-4xl mb-2">✅</div>
      <h2 className="text-xl font-bold text-foreground">How it'll look</h2>
      <p className="text-xs text-muted-foreground mb-4">This is what others will see.</p>

      <Card className="border shadow-sm flex-1">
        <CardContent className="p-4">
          {form.image_urls[0] && (
            <img src={form.image_urls[0]} alt="" className="w-full h-32 object-cover rounded-xl mb-3" />
          )}
          <Badge variant="secondary" className="text-[10px] mb-1">{cat?.emoji} {cat?.label}</Badge>
          <h3 className="font-semibold text-foreground">{form.title || 'Untitled'}</h3>
          {form.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{form.description}</p>}
          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-3">
            {(isFree || form.price) && (
              <span className="font-semibold text-accent">{isFree ? 'Free 🎁' : `₹${form.price}`}</span>
            )}
            {(form.city || form.area || form.pin_code) && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {[form.area, form.city, form.pin_code].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
          {!form.hide_address && form.address && (
            <p className="text-xs text-muted-foreground mt-1">📌 {form.address}</p>
          )}
          <div className="flex gap-2 mt-3 pt-3 border-t border-border">
            {form.hide_contact ? (
              <Button size="sm" variant="outline" className="gap-1 text-xs h-8">
                <MessageCircle className="w-3 h-3" /> Message in chat
              </Button>
            ) : (
              form.contact && <Badge variant="outline" className="text-xs">📞 {form.contact}</Badge>
            )}
            {form.hide_address && (
              <Badge variant="secondary" className="text-[10px] gap-1"><Lock className="w-3 h-3" /> Address private</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2 pt-4">
        <Button variant="outline" className="flex-1" onClick={back} disabled={posting}>
          <ArrowLeft className="w-4 h-4" /> Edit
        </Button>
        <Button className="flex-[2] h-12 text-base" onClick={submit} disabled={posting || !form.title.trim()}>
          {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4 mr-1" /> Post listing 🚀</>}
        </Button>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="max-w-md w-full mx-auto px-5 pt-5 pb-8 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <button onClick={back} className="p-2 -ml-2 rounded-xl hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-semibold text-foreground">New listing</h1>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5 mb-4">
          {Array.from({ length: total }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? 'flex-[2] bg-accent' : i < step ? 'flex-1 bg-accent/60' : 'flex-1 bg-muted'
              }`}
            />
          ))}
        </div>

        <div className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            {step === 0 && Step1}
            {step === 1 && Step2}
            {step === 2 && Step3}
            {step === 3 && Step4}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default CreateListingWizard;
