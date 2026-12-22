import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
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
import CoachMark from '@/components/CoachMark';
import MemberProfileSheet from '@/components/admin/MemberProfileSheet';
import { UserPlus, Search, Phone, QrCode, Trash2, Edit, Loader2, ArrowLeft, BookOpen, GraduationCap, FileText, CreditCard, Copy, Camera, IndianRupee, IdCard, MessageCircle } from 'lucide-react';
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
  const [profileMember, setProfileMember] = useState<any>(null);
  const [profileTab, setProfileTab] = useState<'profile' | 'chat'>('profile');
  const viewMode: 'library' | 'coaching' = library?.business_type === 'coaching' ? 'coaching' : 'library';
  const libShifts: Array<{ name: string; start?: string; end?: string }> = Array.isArray((library as any)?.shifts) ? (library as any).shifts : [];
  const libBatches: Array<{ name: string; subject?: string; start?: string; end?: string; price?: number | string }> = Array.isArray((library as any)?.batches) ? (library as any).batches : [];
  const [form, setForm] = useState({
    name: '', phone: '', subscription_type: 'monthly',
    address: '', father_name: '', college_name: '', course: '', class_name: '',
    batch: '', payment_now: '', dues: '',
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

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

  // Realtime: refresh members + memberships + attendance instantly
  useEffect(() => {
    if (!library) return;
    const ch = supabase.channel(`members-realtime-${library.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['members', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `library_id=eq.${library.id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['members', library.id] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_memberships', filter: `library_id=eq.${library.id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['members', library.id] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [library, queryClient]);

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

      // Generate structured member code: XXXX-MM-NNNNN
      let structuredCode: string | null = null;
      try {
        const { data: codeRes } = await supabase.rpc('generate_member_code', { _library_id: library.id });
        if (codeRes && typeof codeRes === 'string') structuredCode = codeRes;
      } catch (e) {
        // Fall back to random default if RPC fails
      }

      const insertPayload: any = {
        library_id: library.id, name: data.name, phone: data.phone,
        subscription_type: data.subscription_type,
        shift_name: data.batch || null,
      };
      if (structuredCode) insertPayload.unique_code = structuredCode;

      const { data: newMember, error } = await supabase.from('members').insert(insertPayload).select().single();
      if (error) throw error;

      setGeneratedCode(newMember.unique_code);

      // Upload photo and documents for student record
      let photoUrl = null;
      let receiptUrl = null;
      let aadhaarUrl = null;
      if (photoFile) photoUrl = await uploadFile(photoFile, 'photos');
      if (receiptFile) receiptUrl = await uploadFile(receiptFile, 'receipts');
      if (aadhaarFile) aadhaarUrl = await uploadFile(aadhaarFile, 'aadhaar');

      if (data.address || data.father_name || data.college_name || photoFile || receiptFile || aadhaarFile) {
        await supabase.from('students').insert({
          library_id: library.id,
          name: data.name,
          father_name: data.father_name || null,
          mobile: data.phone,
          address: data.address || null,
          college_name: data.college_name || null,
          course: data.course || null,
          class_name: data.class_name || null,
          photo_url: photoUrl,
          payment_receipt_url: receiptUrl,
          aadhaar_url: aadhaarUrl,
        });
      }

      // Auto-create initial billing records (paid + dues), so Bills always stays in sync.
      const paidAmt = parseFloat(data.payment_now) || 0;
      const duesAmt = parseFloat(data.dues) || 0;
      const billingInserts: any[] = [];
      if (paidAmt > 0) billingInserts.push({
        library_id: library.id, member_id: newMember.id, amount: paidAmt,
        status: 'paid', billing_type: 'subscription', description: 'Initial payment on join',
      });
      // If no payment captured at all, still create a pending subscription record
      // using the library's monthly_rate so bills stay synced.
      const fallbackDue = duesAmt > 0 ? duesAmt : (paidAmt === 0 ? Number(library.monthly_rate || 0) : 0);
      if (fallbackDue > 0) billingInserts.push({
        library_id: library.id, member_id: newMember.id, amount: fallbackDue,
        status: 'pending', billing_type: 'subscription', description: 'Subscription dues',
      });
      if (billingInserts.length > 0) {
        await supabase.from('billing_records').insert(billingInserts);
      }

      return newMember;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      toast.success('Student added — billing synced!');
    },
    onError: (err: any) => toast.error(err.message),
    onSettled: () => setUploading(false),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase.from('members').update({ name: data.name, phone: data.phone, subscription_type: data.subscription_type }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); setEditMember(null); toast.success('Updated!'); },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('members').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['members'] }); toast.success('Removed'); },
    onError: (err: any) => toast.error(err.message),
  });

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied!');
  };

  const resetForm = () => {
    setForm({ name: '', phone: '', subscription_type: 'monthly', address: '', father_name: '', college_name: '', course: '', class_name: '', batch: '', payment_now: '', dues: '' });
    setReceiptFile(null);
    setAadhaarFile(null);
    setPhotoFile(null);
    setGeneratedCode(null);
  };

  const filtered = members?.filter(m => m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search) || m.unique_code.includes(search)) ?? [];

  return (
    <AdminLayout title="Students">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Students</h1>
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><UserPlus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New {viewMode === 'library' ? 'Student' : 'Student'}</DialogTitle>
                <DialogDescription>Fill in details. A unique ID like <span className="font-mono text-foreground">XXXX-MM-00001</span> will be auto-generated (4 letters of your library + month + sequence).</DialogDescription>
              </DialogHeader>

              {generatedCode ? (
                <div className="space-y-4 mt-2 text-center">
                  <div className="p-6 rounded-2xl bg-green-500/10 border border-green-500/20">
                    <IdCard className="w-10 h-10 text-green-600 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground mb-1">Student ID Generated</p>
                    <p className="text-2xl font-bold font-mono text-foreground">#{generatedCode}</p>
                  </div>
                  <div className="flex justify-center">
                    <QRCodeSVG value={generatedCode} size={150} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1 gap-1" onClick={() => copyCode(generatedCode)}>
                      <Copy className="w-4 h-4" /> Copy ID
                    </Button>
                    <Button className="flex-1" onClick={() => { setDialogOpen(false); resetForm(); }}>Done</Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 mt-2">
                  {/* Photo Upload */}
                  <div className="flex justify-center">
                    <label className="w-20 h-20 rounded-full bg-muted flex items-center justify-center cursor-pointer hover:bg-muted/80 transition-colors overflow-hidden border-2 border-dashed border-border">
                      {photoFile ? (
                        <img src={URL.createObjectURL(photoFile)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-6 h-6 text-muted-foreground" />
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
                    </label>
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" placeholder="Full name" /></div>
                    <div><Label>Phone *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1" type="tel" placeholder="Mobile" /></div>
                  </div>
                  <div><Label>Father's Name</Label><Input value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="mt-1" placeholder="Father's name" /></div>
                  <div><Label>Full Address</Label><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" placeholder="Complete address with pin code" rows={2} /></div>

                  {/* Academic Info — only for library mode (coaching skips college/course) */}
                  {viewMode === 'library' && (
                    <>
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
                              <SelectItem value="yearly">Yearly</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Shift dropdown for LIBRARY */}
                  {viewMode === 'library' && libShifts.length > 0 && (
                    <div>
                      <Label>Shift</Label>
                      <Select value={form.batch} onValueChange={(v) => setForm({ ...form, batch: v })}>
                        <SelectTrigger className="mt-1"><SelectValue placeholder="Choose shift timing" /></SelectTrigger>
                        <SelectContent>
                          {libShifts.map((s, i) => (
                            <SelectItem key={i} value={s.name}>{s.name} {s.start && s.end ? `· ${s.start} - ${s.end}` : ''}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Batch dropdown for COACHING (name + subject + price) */}
                  {viewMode === 'coaching' && (
                    <>
                      <div>
                        <Label>Batch *</Label>
                        {libBatches.length > 0 ? (
                          <Select value={form.batch} onValueChange={(v) => setForm({ ...form, batch: v })}>
                            <SelectTrigger className="mt-1"><SelectValue placeholder="Select a batch" /></SelectTrigger>
                            <SelectContent>
                              {libBatches.map((b, i) => (
                                <SelectItem key={i} value={b.name}>
                                  {b.name}{b.subject ? ` · ${b.subject}` : ''}{b.price ? ` · ₹${b.price}` : ''}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} className="mt-1" placeholder="Add batches in Settings first" />
                        )}
                        <p className="text-[10px] text-muted-foreground mt-1">Manage batches in <span className="text-accent">Library Settings → Hours & Batches</span></p>
                      </div>
                      <div>
                        <Label>Subscription</Label>
                        <Select value={form.subscription_type} onValueChange={(v) => setForm({ ...form, subscription_type: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="yearly">Yearly</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}

                  {/* Payment Info */}
                  <div className="space-y-3 pt-2 border-t border-border">
                    <p className="text-sm font-medium text-foreground flex items-center gap-2"><IndianRupee className="w-4 h-4 text-muted-foreground" /> Payment</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-green-600">Payment Now (₹)</Label>
                        <Input type="number" value={form.payment_now} onChange={(e) => setForm({ ...form, payment_now: e.target.value })} className="mt-1" placeholder="0" />
                      </div>
                      <div>
                        <Label className="text-destructive">Dues (₹)</Label>
                        <Input type="number" value={form.dues} onChange={(e) => setForm({ ...form, dues: e.target.value })} className="mt-1" placeholder="0" />
                      </div>
                    </div>
                  </div>

                  {/* Document Uploads — Mandatory */}
                  <div className="space-y-3 pt-2 border-t border-border">
                    <p className="text-sm font-medium text-foreground">Documents <span className="text-destructive">*</span> <span className="text-[10px] text-muted-foreground font-normal">(required for verification)</span></p>
                    <div>
                      <Label className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-muted-foreground" /> Payment Receipt *</Label>
                      <div className="mt-1">
                        <input type="file" accept="image/*,.pdf" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                          className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-muted file:text-foreground hover:file:bg-muted/80" />
                      </div>
                      {receiptFile && <p className="text-[10px] text-green-600 mt-1">✓ {receiptFile.name}</p>}
                    </div>
                    <div>
                      <Label className="flex items-center gap-2"><FileText className="w-4 h-4 text-muted-foreground" /> Aadhaar Card *</Label>
                      <div className="mt-1">
                        <input type="file" accept="image/*,.pdf" onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)}
                          className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-muted file:text-foreground hover:file:bg-muted/80" />
                      </div>
                      {aadhaarFile && <p className="text-[10px] text-green-600 mt-1">✓ {aadhaarFile.name}</p>}
                    </div>
                  </div>

                  <Button className="w-full" onClick={() => {
                    if (!receiptFile || !aadhaarFile) { toast.error('Payment receipt and Aadhaar are required'); return; }
                    if (viewMode === 'coaching' && !form.batch) { toast.error('Please select a batch'); return; }
                    addMutation.mutate(form);
                  }} disabled={addMutation.isPending || uploading || !form.name || !form.phone}>
                    {(addMutation.isPending || uploading) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {(addMutation.isPending || uploading) ? 'Adding...' : 'Add Student'}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* Find by User ID or Phone */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Find by User ID, phone, or name..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11" />
        </div>

        {isLoading ? (
          <ListSkeleton count={5} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No students found</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "Add" to add your first student</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((member) => (
              <Card
                key={member.id}
                className="border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => { setProfileTab('profile'); setProfileMember(member); }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground">{member.name}</p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5"><Phone className="w-3 h-3" /> {member.phone}</div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${member.status === 'active' ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground'}`}>{member.status}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-accent/10 text-accent">{member.subscription_type}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); copyCode(member.unique_code); }}
                          className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono hover:text-foreground transition-colors"
                        >
                          #{member.unique_code} <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setProfileTab('chat'); setProfileMember(member); }} aria-label="Chat"><MessageCircle className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setQrMember(member)}><QrCode className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(member.id); }}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Floating Add Button (mobile) */}
        <button onClick={() => setDialogOpen(true)}
          className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg flex items-center justify-center md:hidden z-40 hover:shadow-xl transition-shadow">
          <UserPlus className="w-6 h-6" />
        </button>

        <CoachMark
          id="members_add_first"
          title="Add your first student"
          text="Tap the + button to register a new student. They'll get a unique code and QR for check-in."
          position="bottom-right"
        />

        <Dialog open={!!qrMember} onOpenChange={() => setQrMember(null)}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>{qrMember?.name}'s QR Code</DialogTitle></DialogHeader>
            <DialogDescription className="sr-only">QR code for student identification</DialogDescription>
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
            <DialogHeader><DialogTitle>Edit Student</DialogTitle></DialogHeader>
            <DialogDescription className="sr-only">Edit student details</DialogDescription>
            {editMember && (
              <div className="space-y-4 mt-2">
                <div><Label>Name</Label><Input value={editMember.name} onChange={(e) => setEditMember({ ...editMember, name: e.target.value })} className="mt-1" /></div>
                <div><Label>Phone</Label><Input value={editMember.phone} onChange={(e) => setEditMember({ ...editMember, phone: e.target.value })} className="mt-1" /></div>
                <div>
                  <Label>Subscription</Label>
                  <Select value={editMember.subscription_type} onValueChange={(v) => setEditMember({ ...editMember, subscription_type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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

        <MemberProfileSheet
          open={!!profileMember}
          onOpenChange={(o) => { if (!o) setProfileMember(null); }}
          member={profileMember}
          libraryId={library?.id}
          initialTab={profileTab}
        />
      </div>
    </AdminLayout>
  );
};

export default Members;
