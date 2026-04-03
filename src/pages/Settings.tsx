import { useState, useEffect } from 'react';
import { useLibrary } from '@/hooks/useLibrary';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import BottomNav from '@/components/BottomNav';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

const Settings = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    total_seats: 0,
    pricing_model: 'monthly',
    hourly_rate: 0,
    monthly_rate: 0,
    opening_time: '06:00',
    closing_time: '22:00',
  });

  useEffect(() => {
    if (library) {
      setForm({
        name: library.name,
        address: library.address || '',
        total_seats: library.total_seats,
        pricing_model: library.pricing_model,
        hourly_rate: Number(library.hourly_rate) || 0,
        monthly_rate: Number(library.monthly_rate) || 0,
        opening_time: library.opening_time || '06:00',
        closing_time: library.closing_time || '22:00',
      });
    }
  }, [library]);

  const handleSave = async () => {
    if (!library) return;
    setLoading(true);
    const { error } = await supabase
      .from('libraries')
      .update(form)
      .eq('id', library.id);
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      toast.success('Settings saved!');
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Library Settings</h1>
        </div>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 space-y-4">
            <div>
              <Label>Library Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-11" />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 h-11" />
            </div>
            <div>
              <Label>Total Seats</Label>
              <Input type="number" value={form.total_seats} onChange={(e) => setForm({ ...form, total_seats: parseInt(e.target.value) || 0 })} className="mt-1 h-11" />
            </div>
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
              <div>
                <Label>Hourly Rate (₹)</Label>
                <Input type="number" value={form.hourly_rate || ''} onChange={(e) => setForm({ ...form, hourly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" />
              </div>
              <div>
                <Label>Monthly Rate (₹)</Label>
                <Input type="number" value={form.monthly_rate || ''} onChange={(e) => setForm({ ...form, monthly_rate: parseFloat(e.target.value) || 0 })} className="mt-1 h-11" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Opening</Label>
                <Input type="time" value={form.opening_time} onChange={(e) => setForm({ ...form, opening_time: e.target.value })} className="mt-1 h-11" />
              </div>
              <div>
                <Label>Closing</Label>
                <Input type="time" value={form.closing_time} onChange={(e) => setForm({ ...form, closing_time: e.target.value })} className="mt-1 h-11" />
              </div>
            </div>
            <Button className="w-full h-12" onClick={handleSave} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Save Settings</>}
            </Button>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
};

export default Settings;
