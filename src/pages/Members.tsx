import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminLayout from '@/components/AdminLayout';
import { ListSkeleton } from '@/components/ListSkeleton';
import { UserPlus, Search, Phone, QrCode, Trash2, Edit, Loader2, ArrowLeft, BookOpen, GraduationCap, MapPin, FileText, Upload, CreditCard, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

const Members = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [qrMember, setQrMember] = useState<any>(null);
  const [editMember, setEditMember] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'library' | 'coaching'>('library');
  const [form, setForm] = useState({
    name: '', phone: '', subscription_type: 'monthly',
    address: '', father_name: '', college_name: '', course: '', class_name: '',
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: members, isLoading } = useQuery({
    queryKey: ['members', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('members').select('*').eq('library_id', library.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  const uploadFile = async (file: File, folder: string) => {
    const ext = file.name.split('.').pop();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('student-documents').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('student-documents').getPublicUrl(path);
    return data.publicUrl;
  };

  const addMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      if (!library) throw new Error('No library');
      setUploading(true);
      
      // First add the member
      const { data: newMember, error } = await supabase.from('members').insert({
        library_id: library.id, name: data.name, phone: data.phone,
        subscription_type: data.subscription_type,
      }).select().single();
      if (error) throw error;

      // If we have a student record to add (for detailed info)
      if (data.address || data.father_name || data.college_name || receiptFile || aadhaarFile) {
        let receiptUrl = null;
        let aadhaarUrl = null;
        if (receiptFile) receiptUrl = await uploadFile(receiptFile, 'receipts');
        if (aadhaarFile) aadhaarUrl = await uploadFile(aadhaarFile, 'aadhaar');

        await supabase.from('students').insert({
          library_id: library.id,
          name: data.name,
          father_name: data.father_name || null,
          mobile: data.phone,
          address: data.address || null,
          college_name: data.college_name || null,
          course: data.course || null,
          class_name: data.class_name || null,
          payment_receipt_url: receiptUrl,
          aadhaar_url: aadhaarUrl,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      setDialogOpen(false);
      setForm({ name: '', phone: '', subscription_type: 'monthly', address: '', father_name: '', college_name: '', course: '', class_name: '' });
      setReceiptFile(null);
      setAadhaarFile(null);
      toast.success('Member added!');
    },
    onError: (err: any) => toast.error(err.message),
    onSettled: () => setUploading(false),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase.from('members').update({ name: data.name, phone: data.phone, subscription_type: data.subscription_type }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); setEditMember(null); toast.success('Member updated!'); },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('members').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); toast.success('Member removed'); },
    onError: (err: any) => toast.error(err.message),
  });

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied!');
  };

  const filtered = members?.filter(m => m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search) || m.unique_code.includes(search)) ?? [];

  return (
    <AdminLayout title="Members">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Members</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><UserPlus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New {viewMode === 'library' ? 'Member' : 'Student'}</DialogTitle>
                <DialogDescription>Fill in all required details. A unique ID will be auto-generated.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" placeholder="Full name" /></div>
                  <div><Label>Phone *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1" type="tel" placeholder="Mobile number" /></div>
                </div>
                <div><Label>Father's Name</Label><Input value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="mt-1" placeholder="Father's name" /></div>
                <div><Label>Full Address</Label><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" placeholder="Complete address with pin code" rows={2} /></div>
                
                {/* Academic Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>College / School</Label><Input value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="mt-1" placeholder="Institution" /></div>
                  <div><Label>Course</Label><Input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="mt-1" placeholder="e.g., B.Tech" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Class / Year</Label><Input value={form.class_name} onChange={(e) => setForm({ ...form, class_name: e.target.value })} className="mt-1" placeholder="e.g., 2nd Year" /></div>
                  <div>
                    <Label>Subscription</Label>
                    <Select value={form.subscription_type} onValueChange={(v) => setForm({ ...form, subscription_type: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Document Uploads */}
                <div className="space-y-3 pt-2 border-t border-border">
                  <p className="text-sm font-medium text-foreground">Documents</p>
                  <div>
                    <Label className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-muted-foreground" /> Payment Receipt</Label>
                    <div className="mt-1 flex items-center gap-2">
                      <input type="file" accept="image/*,.pdf" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                        className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-muted file:text-foreground hover:file:bg-muted/80" />
                    </div>
                    {receiptFile && <p className="text-[10px] text-green-600 mt-1">✓ {receiptFile.name}</p>}
                  </div>
                  <div>
                    <Label className="flex items-center gap-2"><FileText className="w-4 h-4 text-muted-foreground" /> Aadhaar Card</Label>
                    <div className="mt-1">
                      <input type="file" accept="image/*,.pdf" onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)}
                        className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-muted file:text-foreground hover:file:bg-muted/80" />
                    </div>
                    {aadhaarFile && <p className="text-[10px] text-green-600 mt-1">✓ {aadhaarFile.name}</p>}
                  </div>
                </div>

                <Button className="w-full" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || uploading || !form.name || !form.phone}>
                  {(addMutation.isPending || uploading) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {(addMutation.isPending || uploading) ? 'Adding...' : `Add ${viewMode === 'library' ? 'Member' : 'Student'}`}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Library / Coaching Toggle */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setViewMode('library')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${viewMode === 'library' ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <BookOpen className="w-4 h-4" /> Library
          </button>
          <button onClick={() => setViewMode('coaching')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${viewMode === 'coaching' ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <GraduationCap className="w-4 h-4" /> Coaching
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, phone, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11" />
        </div>

        {isLoading ? (
          <ListSkeleton count={5} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No {viewMode === 'library' ? 'members' : 'students'} found</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "Add" to add your first {viewMode === 'library' ? 'member' : 'student'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((member) => (
              <Card key={member.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground">{member.name}</p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5"><Phone className="w-3 h-3" /> {member.phone}</div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${member.status === 'active' ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground'}`}>{member.status}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent">{member.subscription_type}</span>
                        <button onClick={() => copyCode(member.unique_code)} className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono hover:text-foreground transition-colors">
                          #{member.unique_code} <Copy className="w-3 h-3" />
                        </button>
                        {viewMode === 'coaching' && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600">Coaching</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setQrMember(member)}><QrCode className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditMember(member)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm('Delete this member?')) deleteMutation.mutate(member.id); }}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Floating Add Button (mobile) */}
        <button
          onClick={() => setDialogOpen(true)}
          className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg flex items-center justify-center md:hidden z-40 hover:shadow-xl transition-shadow"
        >
          <UserPlus className="w-6 h-6" />
        </button>

        <Dialog open={!!qrMember} onOpenChange={() => setQrMember(null)}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>{qrMember?.name}'s QR Code</DialogTitle></DialogHeader>
            <DialogDescription className="sr-only">QR code for member identification</DialogDescription>
            <div className="flex flex-col items-center py-4">
              <QRCodeSVG value={qrMember?.unique_code ?? ''} size={200} />
              <p className="text-sm font-mono text-muted-foreground mt-3">#{qrMember?.unique_code}</p>
              <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={() => copyCode(qrMember?.unique_code || '')}>
                <Copy className="w-3.5 h-3.5" /> Copy Code
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!editMember} onOpenChange={() => setEditMember(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Edit {viewMode === 'library' ? 'Member' : 'Student'}</DialogTitle></DialogHeader>
            <DialogDescription className="sr-only">Edit member details</DialogDescription>
            {editMember && (
              <div className="space-y-4 mt-2">
                <div><Label>Name</Label><Input value={editMember.name} onChange={(e) => setEditMember({ ...editMember, name: e.target.value })} className="mt-1" /></div>
                <div><Label>Phone</Label><Input value={editMember.phone} onChange={(e) => setEditMember({ ...editMember, phone: e.target.value })} className="mt-1" /></div>
                <div><Label>Subscription</Label><Select value={editMember.subscription_type} onValueChange={(v) => setEditMember({ ...editMember, subscription_type: v })}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Daily</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent></Select></div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Unique Code</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-semibold text-foreground">#{editMember.unique_code}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyCode(editMember.unique_code)}><Copy className="w-3 h-3" /></Button>
                  </div>
                </div>
                <Button className="w-full" onClick={() => updateMutation.mutate(editMember)} disabled={updateMutation.isPending}>{updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default Members;
