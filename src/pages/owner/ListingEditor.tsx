import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ImageCropDialog } from '@/components/ImageCropDialog';
import MapPreview from '@/components/maps/MapPreview';
import FacilitiesEditor from '@/components/admin/FacilitiesEditor';
import { fetchOwnerPlaces, KIND_LABEL, tableFor, type PlaceKind } from '@/lib/ownerPlaces';
import { decodeFacilities, encodeFacilities, type Facility } from '@/lib/facilities';

const ListingEditor = () => {
  const { kind: kindParam, id } = useParams<{ kind?: PlaceKind; id?: string }>();
  const isEdit = !!id;
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [kind, setKind] = useState<PlaceKind>(kindParam || 'library');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [seats, setSeats] = useState('');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit || !user) return;
    fetchOwnerPlaces(user.id).then((list) => {
      const p = list.find((x) => x.id === id);
      if (!p) { toast.error('Listing not found'); navigate('/admin/my-listings'); return; }
      setKind(p.kind); setName(p.name); setPrice(p.price ? String(p.price) : '');
      setAddress(p.address || ''); setCity(p.city || ''); setPinCode(p.pin_code || '');
      setDescription(p.description || ''); setOpenTime(p.opening_time?.slice(0, 5) || '');
      setCloseTime(p.closing_time?.slice(0, 5) || ''); setSeats(p.total_seats ? String(p.total_seats) : '');
      setFacilities(decodeFacilities(p.amenities)); setImages(p.images);
      setLoading(false);
    });
  }, [isEdit, id, user, navigate]);

  const onCropped = async (blob: Blob) => {
    setPendingFile(null);
    if (!user) return;
    setUploading(true);
    const path = `listings/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage.from('library-images').upload(path, blob, { contentType: 'image/jpeg' });
    setUploading(false);
    if (error) return toast.error('Photo upload failed');
    setImages((prev) => [...prev, supabase.storage.from('library-images').getPublicUrl(path).data.publicUrl].slice(0, 6));
  };

  const save = async () => {
    if (!user) return;
    if (name.trim().length < 3) return toast.error('Please enter a name (at least 3 letters)');
    if (!city.trim()) return toast.error('Please enter the city');
    if (pinCode && !/^\d{6}$/.test(pinCode)) return toast.error('Pin code must be 6 digits');
    setSaving(true);
    const priceNum = price ? Number(price) : null;
    const amenities = encodeFacilities(facilities);
    let payload: any;
    if (kind === 'library') {
      payload = {
        name: name.trim(), address: address || null, city: city.trim(), pin_code: pinCode || null,
        monthly_rate: priceNum, description: description || null, images, amenities,
        opening_time: openTime || null, closing_time: closeTime || null,
        total_seats: seats ? Number(seats) : 10,
      };
      if (phone) payload.contact_phone = phone;
      if (!isEdit) Object.assign(payload, { admin_id: user.id, business_type: 'library', approval_status: 'approved', is_active: true });
    } else {
      payload = { name: name.trim(), address: address || null, city: city.trim(), rent: priceNum, images, amenities };
      if (phone) payload.contact_phone = phone;
      if (!isEdit) Object.assign(payload, { owner_id: user.id, is_active: true });
    }
    const db = supabase as any;
    const { error } = isEdit
      ? await db.from(tableFor(kind)).update(payload).eq('id', id)
      : await db.from(tableFor(kind)).insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message || 'Could not save listing');
    toast.success(isEdit ? 'Listing updated' : 'Listing is live for students');
    qc.invalidateQueries({ queryKey: ['owner-places', user.id] });
    qc.invalidateQueries({ queryKey: ['library', user.id] });
    navigate('/admin/my-listings');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  const mapQuery = [address, city, pinCode].filter(Boolean).join(', ');

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Back" className="p-2 -ml-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="font-bold text-lg">{isEdit ? `Edit ${KIND_LABEL[kind]}` : 'Add listing'}</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {!isEdit && (
          <div>
            <Label>What are you listing?</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {(['library', 'hostel', 'pg'] as PlaceKind[]).map((k) => (
                <button key={k} onClick={() => setKind(k)}
                  className={`py-3 rounded-lg border text-sm font-semibold ${kind === k ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={`e.g. Saraswati ${KIND_LABEL[kind]}`} /></div>

        <div>
          <Label>Photos (up to 6)</Label>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {images.map((src) => (
              <div key={src} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button onClick={() => setImages((p) => p.filter((x) => x !== src))} aria-label="Remove photo"
                  className="absolute top-1 right-1 bg-background/90 rounded-full p-1"><X className="w-3 h-3" /></button>
              </div>
            ))}
            {images.length < 6 && (
              <button onClick={() => fileRef.current?.click()} className="aspect-square rounded-lg border border-dashed border-border flex flex-col items-center justify-center text-xs text-muted-foreground">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><ImagePlus className="w-5 h-5" />Add photo</>}
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingFile(f); e.target.value = ''; }} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>{kind === 'library' ? 'Monthly fee (₹)' : 'Monthly rent (₹)'}</Label><Input type="number" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
          {kind === 'library' && <div className="space-y-2"><Label>Total seats</Label><Input type="number" inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} /></div>}
        </div>

        {kind === 'library' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Opens at</Label><Input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} /></div>
            <div className="space-y-2"><Label>Closes at</Label><Input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} /></div>
          </div>
        )}

        <div>
          <Label>Facilities</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            {FACILITIES.map((f) => {
              const on = facilities.includes(f);
              return (
                <button key={f} onClick={() => setFacilities((p) => on ? p.filter((x) => x !== f) : [...p, f])}
                  className={`px-3 py-1.5 rounded-full border text-xs ${on ? 'bg-primary text-primary-foreground border-primary' : 'border-border'}`}>{f}</button>
              );
            })}
          </div>
        </div>

        {kind === 'library' && <div className="space-y-2"><Label>About</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Quiet AC hall, separate girls section…" /></div>}

        <div className="space-y-2"><Label>Address</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, landmark" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
          {kind === 'library' && <div className="space-y-2"><Label>Pin code</Label><Input inputMode="numeric" maxLength={6} value={pinCode} onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))} /></div>}
        </div>
        {mapQuery.length > 5 && <MapPreview query={mapQuery} height={180} />}

        <div className="space-y-2">
          <Label>Contact phone {isEdit && <span className="text-muted-foreground font-normal">(leave empty to keep current)</span>}</Label>
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Kept private — students message you in chat" />
        </div>
      </main>

      <div className="fixed bottom-0 inset-x-0 bg-background border-t border-border p-3">
        <div className="max-w-2xl mx-auto">
          <Button className="w-full h-12" onClick={save} disabled={saving || uploading}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isEdit ? 'Save changes' : 'Publish listing'}
          </Button>
        </div>
      </div>

      <ImageCropDialog open={!!pendingFile} file={pendingFile} aspect={4 / 3} onClose={() => setPendingFile(null)} onCropped={onCropped} title="Crop photo" />
    </div>
  );
};

export default ListingEditor;
