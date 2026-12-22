import { useState, useRef } from 'react';
import { useNavigate } from '@/lib/router-compat';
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
import {
  ArrowLeft, ArrowRight, Loader2, Camera, ImageIcon, X, Lock, MessageCircle,
  MapPin, CheckCircle2, Sparkles, AlertTriangle, Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { burstConfetti } from '@/lib/confetti';
import MapPreview from '@/components/maps/MapPreview';

type Category = { value: string; label: string; emoji: string; placeholder: string };

const CATEGORIES: Category[] = [
  { value: 'notes_books', label: 'Books / Notes', emoji: '📚', placeholder: 'e.g. Class 12 Physics NCERT (good condition)' },
  { value: 'room_rent', label: 'Room / Roommate', emoji: '🪑', placeholder: 'e.g. 1 seat in 2BHK near campus' },
  { value: 'home_tuition', label: 'Tuition / Service', emoji: '🎓', placeholder: 'e.g. Maths home tuition (10th–12th)' },
  { value: 'find_partner', label: 'Find study partner', emoji: '🤝', placeholder: 'e.g. UPSC partner — daily 6 hr at library' },
];

const TIPS = [
  '🌱 Apna sapna list karo, paisa kamao 💪',
  '📸 Saaf photo = 3× zyada response!',
  '✨ AI tumhare liye title likh dega — try karo!',
  '🔒 Privacy aapke haath me hai',
  '🚀 Ek tap aur listing live!',
];

const screen = {
  initial: { opacity: 0, x: 32 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -32 },
  transition: { type: 'spring' as const, stiffness: 280, damping: 28 },
};

const CreateListingWizard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [step, setStep] = useState(0);
  const [posting, setPosting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [unsafeWarning, setUnsafeWarning] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    type: '',
    title: '',
    price: '',
    description: '',
    tags: [] as string[],
    image_urls: [] as string[],
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
    area: (profile as any)?.area || '',
    address: '',
    contact: '',
    hide_address: false,
    hide_contact: false,
  });

  const total = 5;
  const update = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const cat = CATEGORIES.find((c) => c.value === form.type);

  const canNext = () => {
    if (step === 0) return !!form.type;
    if (step === 1) return form.image_urls.length > 0 || true; // photos optional
    if (step === 2) return !!form.title.trim();
    if (step === 3) return true;
    return true;
  };

  const next = () => { if (canNext()) setStep((s) => Math.min(s + 1, total - 1)); };
  const back = () => (step === 0 ? navigate(-1) : setStep((s) => s - 1));

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>, autoScan = false) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !user) return;
    if (form.image_urls.length >= 3) { toast.error('Max 3 photos'); return; }
    setUploading(true);
    let firstUrl: string | null = null;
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
      firstUrl = uploaded[0];
      setForm((f) => ({ ...f, image_urls: [...f.image_urls, ...uploaded] }));
      toast.success(`${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} added ✨`);
    } catch {
      toast.error('Upload failed');
    }
    setUploading(false);
    e.target.value = '';
    if (autoScan && firstUrl) {
      setTimeout(() => aiAutofillFromUrl(firstUrl!), 200);
    }
  };

  const removePhoto = (idx: number) => {
    setForm((f) => ({ ...f, image_urls: f.image_urls.filter((_, i) => i !== idx) }));
  };

  const aiAutofillFromUrl = async (image_url: string) => {
    setAiLoading(true);
    setUnsafeWarning(null);
    try {
      const { data, error } = await supabase.functions.invoke('ai-listing-helper', {
        body: { image_url },
      });
      if (error) throw error;
      if (data?.title) update('title', data.title);
      if (data?.description) update('description', data.description);
      if (data?.suggested_category && CATEGORIES.find(c => c.value === data.suggested_category)) {
        update('type', data.suggested_category);
      }
      if (typeof data?.price_hint === 'number' && data.price_hint > 0) {
        update('price', String(Math.round(data.price_hint)));
        setIsFree(false);
      }
      if (Array.isArray(data?.tags)) update('tags', data.tags.slice(0, 3));
      if (data?.is_unsafe) {
        setUnsafeWarning(data.unsafe_reason || 'Suspicious content detected');
      }
      toast.success('AI ne soch liya — ab thoda check karo aur Next dabao 👍');
    } catch (err: any) {
      toast.error(err.message || 'AI helper failed');
    }
    setAiLoading(false);
  };

  const aiAutofill = async () => {
    if (!form.image_urls[0]) { toast.error('Add a photo first'); return; }
    await aiAutofillFromUrl(form.image_urls[0]);
  };

  const submit = async () => {
    if (!user) return;
    setPosting(true);
    try {
      const { data, error } = await supabase.from('listings').insert({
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
        tags: form.tags,
        hide_address: form.hide_address,
        hide_contact: form.hide_contact,
      } as any).select('id, approval_status, flagged').single();
      if (error) throw error;
      const isPending = data?.approval_status === 'pending' || data?.flagged;
      if (isPending) {
        toast.info('Admin review ke baad live hoga 🛡️');
        setTimeout(() => navigate(`/student/listings/under-review/${data!.id}`), 400);
      } else {
        burstConfetti();
        toast.success('Listing live hai! 🚀');
        setTimeout(() => navigate(`/student/listings/${data!.id}`), 600);
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not post');
      setPosting(false);
    }
  };

  // ── STEP 1: category ──
  const Step1 = (
    <motion.div key="s1" {...screen} className="flex-1 flex flex-col">
      <div className="text-5xl mb-2">🛍️</div>
      <h2 className="text-xl font-bold text-foreground">Kya list karna hai?</h2>
      <p className="text-xs text-muted-foreground mb-4">Tap karo — bas ek seedha sa choice.</p>
      <div className="grid grid-cols-2 gap-3">
        {CATEGORIES.map((c) => {
          const active = form.type === c.value;
          return (
            <motion.button
              key={c.value}
              whileTap={{ scale: 0.96 }}
              onClick={() => { update('type', c.value); setTimeout(next, 180); }}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                active ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/40'
              }`}
            >
              <div className="text-3xl mb-2">{c.emoji}</div>
              <p className="text-sm font-semibold text-foreground leading-tight">{c.label}</p>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );

  // ── STEP 2: photos ──
  const Step2 = (
    <motion.div key="s2" {...screen} className="flex-1 flex flex-col">
      <div className="text-4xl mb-2">📸</div>
      <h2 className="text-xl font-bold text-foreground">Photos add karo</h2>
      <p className="text-xs text-muted-foreground mb-4">Up to 3 photos. Camera ya gallery — dono se chalega.</p>

      {/* PhonePe-style scan-to-autofill hero card */}
      {form.image_urls.length === 0 && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => scanRef.current?.click()}
          disabled={uploading || aiLoading}
          className="relative w-full mb-4 p-5 rounded-2xl border-2 border-dashed border-accent/50 bg-gradient-to-br from-accent/10 via-primary/5 to-accent/5 flex items-center gap-4 overflow-hidden"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shrink-0 shadow-lg">
            {uploading || aiLoading ? (
              <Loader2 className="w-6 h-6 text-primary-foreground animate-spin" />
            ) : (
              <Camera className="w-6 h-6 text-primary-foreground" />
            )}
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
              Scan & Auto-fill <Sparkles className="w-3.5 h-3.5 text-accent" />
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {aiLoading ? 'AI dekh raha hai...' : 'Phone scanner jaisa — tap karo, photo lo, AI baki sab fill karega'}
            </p>
          </div>
          <input
            ref={scanRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleImage(e, true)}
            disabled={uploading || aiLoading}
          />
        </motion.button>
      )}

      {/* Photo previews */}
      {form.image_urls.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {form.image_urls.map((url, idx) => (
            <motion.div
              key={idx}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative aspect-square"
            >
              <img src={url} alt="" className="w-full h-full object-cover rounded-xl" />
              <button onClick={() => removePhoto(idx)} className="absolute top-1 right-1 p-1 bg-background/95 rounded-full shadow-sm border border-border">
                <X className="w-3.5 h-3.5" />
              </button>
              {idx === 0 && <Badge className="absolute bottom-1 left-1 text-[9px] h-5 px-1.5">Cover</Badge>}
            </motion.div>
          ))}
        </div>
      )}

      {/* Camera + Gallery as a single wider tile when no photos yet, otherwise inline add tiles */}
      {form.image_urls.length < 3 && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => cameraRef.current?.click()}
            disabled={uploading}
            className="flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 border-dashed border-accent/40 bg-accent/5 hover:bg-accent/10 transition-all disabled:opacity-50 aspect-square"
          >
            {uploading ? <Loader2 className="w-7 h-7 animate-spin text-accent" /> : <Camera className="w-7 h-7 text-accent" />}
            <p className="text-xs font-semibold text-foreground mt-1">Camera</p>
            <p className="text-[10px] text-muted-foreground">Take a photo</p>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => galleryRef.current?.click()}
            disabled={uploading}
            className="flex flex-col items-center justify-center gap-1 p-4 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all disabled:opacity-50 aspect-square"
          >
            {uploading ? <Loader2 className="w-7 h-7 animate-spin text-primary" /> : <ImageIcon className="w-7 h-7 text-primary" />}
            <p className="text-xs font-semibold text-foreground mt-1">Gallery</p>
            <p className="text-[10px] text-muted-foreground">Choose photos</p>
          </motion.button>

          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImage} disabled={uploading} />
          <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImage} disabled={uploading} />
        </div>
      )}

      <p className="text-[10px] text-muted-foreground text-center mb-2">
        {form.image_urls.length} / 3 photos · First one becomes the cover
      </p>


      {form.image_urls[0] && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full gap-2 text-xs h-10 border-accent/40 bg-accent/5"
            onClick={aiAutofill}
            disabled={aiLoading}
          >
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-accent" />}
            {aiLoading ? 'AI dekh raha hai... (5-10s)' : '✨ Auto-fill from photo (title, price, tags)'}
          </Button>
          <p className="text-[10px] text-muted-foreground italic mt-1.5 text-center">
            ⚠️ AI suggest karta hai — title, price aur description ek baar recheck karo.
          </p>
        </>
      )}

      {unsafeWarning && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 rounded-xl border border-destructive/30 bg-destructive/5 flex gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-destructive">Yeh image suspicious lag rahi hai</p>
            <p className="text-muted-foreground mt-0.5">{unsafeWarning}. Aap publish kar sakte ho lekin admin review ke baad hi live hoga.</p>
          </div>
        </motion.div>
      )}

      {form.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {form.tags.map((t, i) => (
            <Badge key={i} variant="secondary" className="text-[10px]">#{t}</Badge>
          ))}
        </div>
      )}
    </motion.div>
  );

  // ── STEP 3: title + desc + price ──
  const Step3 = (
    <motion.div key="s3" {...screen} className="flex-1 flex flex-col">
      <div className="text-4xl mb-2">✏️</div>
      <h2 className="text-xl font-bold text-foreground">Title, details & price</h2>
      <p className="text-xs text-muted-foreground mb-1">Honest aur short — buyers ko bharosa milega.</p>
      <p className="text-[10px] text-muted-foreground italic mb-4">⚠️ AI auto-fill ka use kiya? Ek baar saari info recheck karo — AI bhi galti kar sakta hai.</p>
      <div className="space-y-4">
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
              Free 🎁 <Switch checked={isFree} onCheckedChange={setIsFree} />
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
          <Label className="text-xs">Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value.slice(0, 160))}
            placeholder="Condition, kya included hai, kyun bech rahe ho..."
            className="mt-1 resize-none"
            rows={3}
          />
          <p className="text-[10px] text-muted-foreground text-right mt-0.5">{form.description.length}/160</p>
        </div>

        {/* Sub-category / tag chooser — below description, makes listings easier to discover */}
        <div>
          <Label className="text-xs">Tag / Sub-category</Label>
          <p className="text-[10px] text-muted-foreground mb-1.5">Pick one — helps buyers find your listing faster.</p>
          <div className="flex flex-wrap gap-1.5">
            {(() => {
              const opts: Record<string, string[]> = {
                notes_books: ['SSC', 'UPSC', 'JEE', 'NEET', 'Class 10', 'Class 12', 'College', 'Novel', 'Other'],
                room_rent: ['1BHK', '2BHK', 'PG shared', 'PG single', 'Hostel', 'Other'],
                home_tuition: ['Maths', 'Science', 'English', 'Coding', 'Music', 'Other'],
                find_partner: ['UPSC', 'JEE', 'NEET', 'SSC', 'Boards', 'College', 'Other'],
              };
              const list = opts[form.type] || ['General', 'Other'];
              return list.map((t) => {
                const selected = form.tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      // single-select sub-category: keep AI-generated tags + replace category tag
                      const aiTags = form.tags.filter((x) => !list.includes(x));
                      update('tags', selected ? aiTags : [t, ...aiTags].slice(0, 4));
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      selected ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {selected ? '✓ ' : ''}{t}
                  </button>
                );
              });
            })()}
          </div>

          {/* Free-form custom tags (YouTube style) */}
          <div className="mt-3">
            <Label className="text-xs">Add your own tags (optional)</Label>
            <p className="text-[10px] text-muted-foreground mb-1.5">Press Enter or comma to add · max 10 · 20 chars each</p>
            <input
              type="text"
              placeholder="e.g. roommate, near-college, morning-study"
              className="w-full h-10 rounded-md border border-input bg-background px-3 text-xs focus:outline-hidden focus:ring-2 focus:ring-ring"
              onKeyDown={(e) => {
                const target = e.currentTarget;
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  const raw = target.value.trim().replace(/,$/, '').replace(/^#/, '');
                  if (!raw) return;
                  const clean = raw.slice(0, 20).toLowerCase().replace(/\s+/g, '-');
                  if (form.tags.includes(clean) || form.tags.length >= 10) { target.value = ''; return; }
                  update('tags', [...form.tags, clean]);
                  target.value = '';
                } else if (e.key === 'Backspace' && !target.value && form.tags.length > 0) {
                  update('tags', form.tags.slice(0, -1));
                }
              }}
            />
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.tags.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => update('tags', form.tags.filter((_, j) => j !== i))}
                    className="px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-semibold hover:bg-destructive/15 hover:text-destructive transition-colors"
                  >
                    #{t} ✕
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </motion.div>
  );

  // ── STEP 4: location & contact + per-field hide ──
  const Step4 = (
    <motion.div key="s4" {...screen} className="flex-1 flex flex-col">
      <div className="text-4xl mb-2">📍</div>
      <h2 className="text-xl font-bold text-foreground">Location & contact</h2>
      <p className="text-xs text-muted-foreground mb-4">Har field ke saath 🔒 hide toggle hai — privacy aapke haath me.</p>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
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

        <div>
          <Label className="text-xs">Area / mohalla</Label>
          <Input value={form.area} onChange={(e) => update('area', e.target.value)} placeholder="Boring Road" className="mt-1 h-11" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <Label className="text-xs">Full address</Label>
            <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground cursor-pointer">
              <Lock className="w-3 h-3" /> Hide
              <Switch checked={form.hide_address} onCheckedChange={(v) => update('hide_address', v)} />
            </label>
          </div>
          <Textarea
            value={form.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="House no., street…"
            className="resize-none"
            rows={2}
          />
          <p className="text-[10px] text-muted-foreground mt-1">On = address chat me hi share hoga. Off = baaki students ko bhi dikhega (recommended).</p>
        </div>

        {/* Live map preview so the listing owner can confirm the pin */}
        {!form.hide_address && (form.address || form.pin_code) && (
          <div>
            <Label className="text-xs flex items-center gap-1 mb-1">
              <MapPin className="w-3 h-3" /> Map preview
            </Label>
            <MapPreview
              query={[form.address, form.area, form.city, form.pin_code].filter(Boolean).join(', ')}
              height={150}
              showOpenButton={false}
            />
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <Label className="text-xs">Phone</Label>
            <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground cursor-pointer">
              <Lock className="w-3 h-3" /> Hide
              <Switch checked={form.hide_contact} onCheckedChange={(v) => update('hide_contact', v)} />
            </label>
          </div>
          <Input
            value={form.contact}
            onChange={(e) => update('contact', e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit number"
            inputMode="numeric"
            className="h-11"
          />
          <p className="text-[10px] text-muted-foreground mt-1">On = sirf chat ke through milega. Off = number listing pe dikhega.</p>
        </div>

        <p className="text-[10px] text-muted-foreground italic pt-1">
          Note: app admins can see full info for moderation only.
        </p>
      </div>
    </motion.div>
  );

  // ── STEP 5: preview ──
  const Step5 = (
    <motion.div key="s5" {...screen} className="flex-1 flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-4xl mb-1">👀</div>
          <h2 className="text-xl font-bold text-foreground">Preview</h2>
          <p className="text-xs text-muted-foreground">Aisa dikhega buyers ko</p>
        </div>
        <button onClick={() => setStep(0)} className="text-xs text-accent gap-1 inline-flex items-center">
          <Pencil className="w-3 h-3" /> Edit
        </button>
      </div>

      <Card className="border shadow-xs">
        <CardContent className="p-4">
          {form.image_urls[0] && (
            <img src={form.image_urls[0]} alt="" className="w-full h-40 object-cover rounded-xl mb-3" />
          )}
          <Badge variant="secondary" className="text-[10px] mb-1.5">{cat?.emoji} {cat?.label}</Badge>
          <h3 className="font-bold text-lg text-foreground leading-tight">{form.title || 'Untitled'}</h3>
          {(isFree || form.price) && (
            <p className="text-xl font-bold text-accent mt-1">{isFree ? 'Free 🎁' : `₹${form.price}`}</p>
          )}
          {form.description && <p className="text-sm text-muted-foreground mt-2">{form.description}</p>}
          {form.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {form.tags.map((t, i) => <Badge key={i} variant="outline" className="text-[9px]">#{t}</Badge>)}
            </div>
          )}

          <div className="border-t border-border my-3" />

          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <p className="text-foreground">{[form.area, form.city, form.pin_code].filter(Boolean).join(' · ') || '—'}</p>
                {form.hide_address ? (
                  <Badge variant="secondary" className="text-[9px] mt-1 gap-1"><Lock className="w-2.5 h-2.5" /> Address hidden</Badge>
                ) : form.address ? (
                  <p className="text-muted-foreground mt-0.5">📌 {form.address}</p>
                ) : null}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MessageCircle className="w-3.5 h-3.5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                {form.hide_contact ? (
                  <Badge variant="secondary" className="text-[9px] gap-1"><Lock className="w-2.5 h-2.5" /> Phone hidden — buyers will message in chat</Badge>
                ) : form.contact ? (
                  <p className="text-foreground">📞 {form.contact}</p>
                ) : (
                  <p className="text-muted-foreground">No contact added</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="text-[11px] text-center text-muted-foreground mt-3 italic">
        Pasand aaya? Niche Publish dabao 🚀 | Kuch badalna hai? Upar Edit pe tap karo.
      </p>
    </motion.div>
  );

  const STEP_TITLES = ['Category', 'Photos', 'Details', 'Location', 'Preview'];

  return (
    <div className="min-h-screen bg-background flex flex-col pb-24">
      <div className="max-w-md w-full mx-auto px-5 pt-5 flex-1 flex flex-col w-full">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <button onClick={back} className="p-2 -ml-2 rounded-xl hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-semibold text-foreground">New listing</h1>
          <span className="ml-auto text-[11px] text-muted-foreground">Step {step + 1} of {total}</span>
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

        {/* Step content with swipe */}
        <motion.div
          drag={canNext() ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={(_, info) => {
            if (info.offset.x < -80 && canNext() && step < total - 1) next();
            else if (info.offset.x > 80 && step > 0) setStep((s) => s - 1);
          }}
          className="flex-1 flex flex-col touch-pan-y"
        >
          <AnimatePresence mode="wait">
            {step === 0 && Step1}
            {step === 1 && Step2}
            {step === 2 && Step3}
            {step === 3 && Step4}
            {step === 4 && Step5}
          </AnimatePresence>
        </motion.div>

        {/* Mascot tip */}
        <motion.div
          key={`tip-${step}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 text-center text-[11px] text-muted-foreground italic"
        >
          {TIPS[step]}
        </motion.div>
      </div>

      {/* Sticky bottom CTA — Swiggy style */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3 z-40">
        <div className="max-w-md mx-auto flex items-center gap-2">
          <Button variant="outline" className="h-12 px-4" onClick={back}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1 text-center text-[11px] text-muted-foreground">
            {STEP_TITLES[step]}
          </div>
          {step < total - 1 ? (
            <Button className="h-12 flex-1 max-w-[180px] gap-1 font-semibold" onClick={next} disabled={!canNext()}>
              Next <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              className="h-12 flex-1 max-w-[200px] gap-1.5 font-semibold text-base"
              onClick={submit}
              disabled={posting || !form.title.trim() || !form.type}
            >
              {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4" /> Publish 🚀</>}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateListingWizard;
