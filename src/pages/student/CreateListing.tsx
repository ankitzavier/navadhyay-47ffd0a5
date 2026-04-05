import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CreateListing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ type: 'room_rent', title: '', description: '', price: '', contact: '', city: '', area: '' });

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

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
                </SelectContent>
              </Select>
            </div>
            <div><Label>Title *</Label><Input placeholder="e.g., 1BHK near campus" value={form.title} onChange={(e) => update('title', e.target.value)} className="h-11 mt-1" /></div>
            <div><Label>Description</Label><Textarea placeholder="Details about your listing..." value={form.description} onChange={(e) => update('description', e.target.value)} className="mt-1" rows={3} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Price (₹)</Label><Input type="number" placeholder="5000" value={form.price} onChange={(e) => update('price', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Contact</Label><Input placeholder="Phone" value={form.contact} onChange={(e) => update('contact', e.target.value)} className="h-11 mt-1" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>City</Label><Input placeholder="City" value={form.city} onChange={(e) => update('city', e.target.value)} className="h-11 mt-1" /></div>
              <div><Label>Area</Label><Input placeholder="Area" value={form.area} onChange={(e) => update('area', e.target.value)} className="h-11 mt-1" /></div>
            </div>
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
