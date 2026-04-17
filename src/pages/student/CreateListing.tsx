import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

const tagOptions = ['Emergency', 'Urgent', 'Featured', 'Verified', 'New'];

const CreateListing = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    type: searchParams.get('type') || 'room_rent',
    title: '', description: '', price: '', contact: '', city: '', area: '', address: '', google_review_link: '', image_url: '', pin_code: '',
    tags: [] as string[],
  });

  const update = (key: string, value: any) => setForm(prev => ({ ...prev, [key]: value }));

  const toggleTag = (tag: string) => {
    setForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter(t => t !== tag) : [...prev.tags, tag],
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `listings/${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('library-images').upload(path, file);
    if (error) { toast.error('Upload failed'); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('library-images').getPublicUrl(path);
    update('image_url', urlData.publicUrl);
    setUploading(false);
    toast.success('Image uploaded');
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('listings').insert({
        user_id: user.id,
        type: form.type,
        title: form.title,
        description: form.description || null,
        price: form.price ? parseFloat(form.price) : null,
        contact: form.contact || null,
        city: form.city || null,
        area: form.area || null,
        address: form.address || null,
        image_url: form.image_url || null,
        tags: form.tags.length > 0 ? form.tags : [],
        google_review_link: form.google_review_link || null,
        pin_code: form.pin_code || null,
      } as any);
      if (error) throw error;
      toast.success('Listing created!');
      navigate('/student/listings');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-xl font-bold text-foreground">New Listing</h1>
        </div>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-5 space-y-4">
            <div>
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => update('type', v)}>
                <SelectTrigger className="h-11 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="room_rent">🏠 Room Rent</SelectItem>
                  <SelectItem value="service">🔧 Service</SelectItem>
                  <SelectItem value="notes_books">📖 Notes & Books</SelectItem>
                  <SelectItem value="home_tuition">🎓 Home Tuition</SelectItem>
                  <SelectItem value="find_partner">🤝 Find Partner</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground mt-1">Hostels, PGs & Coaching are listed by admins only.</p>
              <Select value="hidden" disabled><SelectTrigger className="hidden"><SelectValue /></SelectTrigger>
              </Select>
            </div>
            <div><Label>Title *</Label><Input placeholder="e.g., 1BHK near campus" value={form.title} onChange={(e) => update('title', e.target.value)} className="h-11 mt-1" /></div>
            <div><Label>Description</Label><Textarea placeholder="Details about your listing..." value={form.description} onChange={(e) => update('description', e.target.value)} className="mt-1" rows={3} /></div>
            
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Price (₹)</Label><Input type="number" placeholder="5000" value={form.price} onChange={(e) => update('price', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Contact</Label><Input placeholder="Phone" value={form.contact} onChange={(e) => update('contact', e.target.value)} className="h-11 mt-1" /></div>
            </div>
            
            <div><Label>Full Address</Label><Textarea placeholder="Complete address..." value={form.address} onChange={(e) => update('address', e.target.value)} className="mt-1" rows={2} /></div>

            <div className="grid grid-cols-3 gap-3">
              <div><Label>City</Label><Input placeholder="City" value={form.city} onChange={(e) => update('city', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Area</Label><Input placeholder="Area" value={form.area} onChange={(e) => update('area', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Pin Code</Label><Input placeholder="110001" value={form.pin_code} onChange={(e) => update('pin_code', e.target.value)} className="h-11 mt-1" maxLength={6} /></div>
            </div>

            {/* Tags */}
            <div>
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {tagOptions.map(tag => (
                  <Badge key={tag} variant={form.tags.includes(tag) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs" onClick={() => toggleTag(tag)}>
                    {tag} {form.tags.includes(tag) && <X className="w-3 h-3 ml-1" />}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Image Upload */}
            <div>
              <Label>Image</Label>
              <div className="mt-2">
                {form.image_url ? (
                  <div className="relative">
                    <img src={form.image_url} alt="" className="w-full h-40 object-cover rounded-xl" />
                    <button onClick={() => update('image_url', '')} className="absolute top-2 right-2 p-1 bg-background/80 rounded-full"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                    {uploading ? <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /> : <Upload className="w-6 h-6 text-muted-foreground" />}
                    <span className="text-xs text-muted-foreground">{uploading ? 'Uploading...' : 'Tap to upload image'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                )}
              </div>
            </div>

            {/* Google Review Link */}
            <div><Label>Google Review Link (optional)</Label><Input placeholder="https://g.co/..." value={form.google_review_link} onChange={(e) => update('google_review_link', e.target.value)} className="h-11 mt-1" /></div>

            <Button className="w-full h-12" onClick={handleSubmit} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Listing'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CreateListing;
