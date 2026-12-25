import { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Plus, Loader2, Users, Trash2, Phone, MapPin, Search, IndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';

const StaffManagement = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', role: 'staff', phone: '', address: '', monthly_pay: '' });
  const [saving, setSaving] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const { data: staff, isLoading } = useQuery({
    queryKey: ['staff', library?.id],
    queryFn: async () => {
      const { data } = await supabase.from('staff').select('*').eq('library_id', library!.id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!library,
  });

  const addStaff = async () => {
    if (!library || !form.name.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('staff').insert({
      library_id: library.id, name: form.name, role: form.role,
      phone: form.phone || null, address: form.address || null,
      monthly_pay: form.monthly_pay ? parseFloat(form.monthly_pay) : null,
    } as any);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Staff added!');
    setShowAdd(false);
    setForm({ name: '', role: 'staff', phone: '', address: '', monthly_pay: '' });
    queryClient.invalidateQueries({ queryKey: ['staff'] });
  };

  const filteredStaff = useMemo(() => {
    let list = staff || [];
    if (roleFilter !== 'all') list = list.filter((s: any) => s.role === roleFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((s: any) => s.name?.toLowerCase().includes(q) || s.phone?.includes(q) || s.role?.toLowerCase().includes(q));
    }
    return list;
  }, [staff, roleFilter, search]);

  // Monthly hires & payment chart (last 6 months)
  const chartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setMonth(d.getMonth() - (5 - i)); d.setDate(1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('en-IN', { month: 'short' }), hires: 0, pay: 0 };
    });
    (staff || []).forEach((s: any) => {
      const d = new Date(s.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const slot = months.find(m => m.key === key);
      if (slot) { slot.hires += 1; slot.pay += Number(s.monthly_pay || 0); }
    });
    return months;
  }, [staff]);

  const totalMonthlyPay = (staff || []).reduce((s: number, x: any) => s + Number(x.monthly_pay || 0), 0);
  const roleCounts = (staff || []).reduce((acc: Record<string, number>, s: any) => {
    acc[s.role] = (acc[s.role] || 0) + 1; return acc;
  }, {});

  const deleteStaff = async (id: string) => {
    const { error } = await supabase.from('staff').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success('Staff removed');
    queryClient.invalidateQueries({ queryKey: ['staff'] });
  };

  const roleColors: Record<string, string> = {
    teacher: 'bg-blue-500/10 text-blue-600',
    manager: 'bg-purple-500/10 text-purple-600',
    receptionist: 'bg-green-500/10 text-green-600',
    staff: 'bg-muted text-muted-foreground',
  };

  return (
    <AdminLayout title="Staff Management">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
            <div>
              <h1 className="text-xl font-bold text-foreground">Staff</h1>
              <p className="text-sm text-muted-foreground">{staff?.length || 0} members</p>
            </div>
          </div>
          <Button size="sm" className="gap-1" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" /> Add
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : !staff || staff.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No staff added yet</p>
          </div>
        ) : (
          <>
            {/* Summary + monthly payment chart */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Card className="border-0 shadow-xs">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="w-4 h-4 text-accent" />
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total staff</p>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{staff.length}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-xs">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <IndianRupee className="w-4 h-4 text-green-600" />
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Monthly payout</p>
                  </div>
                  <p className="text-2xl font-bold text-green-600">₹{totalMonthlyPay.toLocaleString('en-IN')}</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-0 shadow-xs mb-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-foreground">Last 6 months</p>
                  <p className="text-[10px] text-muted-foreground">Hires & payout</p>
                </div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))', fontSize: 12 }}
                        formatter={(v: any, name: string) => name === 'pay' ? [`₹${v}`, 'Payout'] : [v, 'Hires']} />
                      <Bar dataKey="pay" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="hires" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Filters */}
            <div className="space-y-2 mb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone, role…" className="pl-10 h-9" />
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {([
                  { key: 'all', label: `All (${staff.length})` },
                  { key: 'teacher', label: `👨‍🏫 Teacher (${roleCounts["teacher"] || 0})` },
                  { key: 'manager', label: `👔 Manager (${roleCounts["manager"] || 0})` },
                  { key: 'receptionist', label: `🖥️ Reception (${roleCounts["receptionist"] || 0})` },
                  { key: 'staff', label: `👤 Staff (${roleCounts["staff"] || 0})` },
                ]).map(c => (
                  <button key={c.key} onClick={() => setRoleFilter(c.key)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                      roleFilter === c.key ? 'bg-accent text-accent-foreground shadow-xs' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}>{c.label}</button>
                ))}
              </div>
            </div>

            {filteredStaff.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm text-muted-foreground">No staff match this filter</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredStaff.map((s: any) => (
                  <Card key={s.id} className="border-0 shadow-xs">
                    <CardContent className="p-4 flex items-start justify-between">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-sm font-bold text-accent shrink-0">
                          {s.name[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-foreground text-sm">{s.name}</p>
                            <Badge className={`text-[10px] border-0 ${roleColors[s.role] || roleColors["staff"]}`}>{s.role}</Badge>
                          </div>
                          {s.monthly_pay != null && (
                            <p className="text-xs font-semibold text-green-600 flex items-center gap-0.5 mt-0.5">
                              <IndianRupee className="w-3 h-3" />{Number(s.monthly_pay).toLocaleString('en-IN')}/mo
                            </p>
                          )}
                          {s.phone && (
                            <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-1"><Phone className="w-2.5 h-2.5" />{s.phone}</p>
                          )}
                          {s.address && (
                            <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5"><MapPin className="w-2.5 h-2.5" />{s.address}</p>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 shrink-0" onClick={() => deleteStaff(s.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Add Staff Member</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="mt-1" /></div>
              <div>
                <Label>Role</Label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="teacher">👨‍🏫 Teacher</SelectItem>
                    <SelectItem value="manager">👔 Manager</SelectItem>
                    <SelectItem value="receptionist">🖥️ Receptionist</SelectItem>
                    <SelectItem value="staff">👤 Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" className="mt-1" type="tel" /></div>
              <div>
                <Label>Monthly Pay (₹)</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                  <Input type="number" inputMode="decimal" value={form.monthly_pay} onChange={e => setForm({ ...form, monthly_pay: e.target.value })} placeholder="e.g. 8000" className="pl-7" />
                </div>
              </div>
              <div><Label>Address</Label><Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Full address" className="mt-1" rows={2} /></div>
              <Button className="w-full" onClick={addStaff} disabled={saving || !form.name.trim()}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Staff'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default StaffManagement;
