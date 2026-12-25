import { useState, useRef } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AdminLayout from '@/components/AdminLayout';
import { ListSkeleton } from '@/components/ListSkeleton';
import { UserPlus, Search, Phone, Trash2, Edit, Loader2, ArrowLeft, ArrowRight, GraduationCap, Hash, Camera, FileText, CreditCard, Eye, Download, IdCard, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { QRCodeSVG } from 'qrcode.react';

const emptyForm = { name: '', father_name: '', mobile: '', address: '', class_name: '', course: '', college_name: '' };

const SUPABASE_URL = import.meta.env["VITE_SUPABASE_URL"];

const Students = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<any>(null);
  const [viewStudent, setViewStudent] = useState<any>(null);
  const [idCardStudent, setIdCardStudent] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [addStep, setAddStep] = useState(1);
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const photoRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLInputElement>(null);
  const aadhaarRef = useRef<HTMLInputElement>(null);

  const resetAddDialog = () => {
    setForm(emptyForm); setPhotoFile(null); setReceiptFile(null); setAadhaarFile(null);
    setAddStep(1); setAddErrors({});
  };

  const validateAddStep = (s: number): boolean => {
    const e: Record<string, string> = {};
    if (s === 1 && !form.name.trim()) e["name"] = 'Name is required';
    setAddErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleAddNext = () => {
    if (!validateAddStep(addStep)) return;
    if (addStep < 3) setAddStep(addStep + 1);
  };

  const uploadFile = async (file: File, path: string) => {
    const { error } = await supabase.storage.from('student-documents').upload(path, file, { upsert: true });
    if (error) throw error;
    return `${SUPABASE_URL}/storage/v1/object/public/student-documents/${path}`;
  };

  const { data: students, isLoading } = useQuery({
    queryKey: ['students', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('students').select('*').eq('library_id', library.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  const addMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      if (!library) throw new Error('No library');
      let photo_url = null, payment_receipt_url = null, aadhaar_url = null;
      const ts = Date.now();
      if (photoFile) photo_url = await uploadFile(photoFile, `${library.id}/photos/${ts}_${photoFile.name}`);
      if (receiptFile) payment_receipt_url = await uploadFile(receiptFile, `${library.id}/receipts/${ts}_${receiptFile.name}`);
      if (aadhaarFile) aadhaar_url = await uploadFile(aadhaarFile, `${library.id}/aadhaar/${ts}_${aadhaarFile.name}`);
      const { error } = await supabase.from('students').insert({
        library_id: library.id, name: data.name,
        father_name: data.father_name || null, mobile: data.mobile || null,
        address: data.address || null, class_name: data.class_name || null,
        course: data.course || null, college_name: data.college_name || null,
        photo_url, payment_receipt_url, aadhaar_url,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setDialogOpen(false); resetAddDialog();
      toast.success('Student added! 🎉');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!library) throw new Error('No library');
      let updates: any = {
        name: data.name, father_name: data.father_name || null,
        mobile: data.mobile || null, address: data.address || null,
        class_name: data.class_name || null, course: data.course || null,
        college_name: data.college_name || null,
      };
      const ts = Date.now();
      if (photoFile) updates.photo_url = await uploadFile(photoFile, `${library.id}/photos/${ts}_${photoFile.name}`);
      if (receiptFile) updates.payment_receipt_url = await uploadFile(receiptFile, `${library.id}/receipts/${ts}_${receiptFile.name}`);
      if (aadhaarFile) updates.aadhaar_url = await uploadFile(aadhaarFile, `${library.id}/aadhaar/${ts}_${aadhaarFile.name}`);
      const { error } = await supabase.from('students').update(updates).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setEditStudent(null);
      setPhotoFile(null); setReceiptFile(null); setAadhaarFile(null);
      toast.success('Student updated!');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['students'] }); toast.success('Student removed'); },
    onError: (err: any) => toast.error(err.message),
  });

  const filtered = students?.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.mobile && s.mobile.includes(search)) ||
    s.unique_id.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const exportCSV = () => {
    if (!filtered.length) return;
    const headers = ['Name', 'Unique ID', 'Father Name', 'Mobile', 'Class', 'Course', 'College', 'Address', 'Status'];
    const rows = filtered.map(s => [s.name, s.unique_id, s.father_name || '', s.mobile || '', s.class_name || '', s.course || '', s.college_name || '', s.address || '', s.status]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `students_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported!');
  };

  const downloadIdCard = (student: any) => {
    setIdCardStudent(student);
  };

  const FileUploadField = ({ label, icon: Icon, file, onFileChange, inputRef, existingUrl }: any) => (
    <div>
      <Label className="flex items-center gap-1"><Icon className="w-3.5 h-3.5" /> {label}</Label>
      <div className="flex items-center gap-2 mt-1">
        <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => inputRef.current?.click()}>
          {file ? file.name.slice(0, 20) : existingUrl ? 'Replace' : 'Upload'}
        </Button>
        {existingUrl && !file && <a href={existingUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-accent underline">View</a>}
        <input ref={inputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => onFileChange(e.target.files?.[0] || null)} />
      </div>
    </div>
  );

  const FormFields = ({ values, onChange, isEdit = false }: { values: typeof form; onChange: (v: typeof form) => void; isEdit?: boolean }) => (
    <div className="space-y-3 mt-2">
      <div><Label>Name *</Label><Input value={values.name} onChange={(e) => onChange({ ...values, name: e.target.value })} className="mt-1" placeholder="Student name" /></div>
      <div><Label>Father's Name</Label><Input value={values.father_name} onChange={(e) => onChange({ ...values, father_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Mobile</Label><Input value={values.mobile} onChange={(e) => onChange({ ...values, mobile: e.target.value })} className="mt-1" type="tel" placeholder="Optional" /></div>
      <div><Label>Class</Label><Input value={values.class_name} onChange={(e) => onChange({ ...values, class_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Course</Label><Input value={values.course} onChange={(e) => onChange({ ...values, course: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>College</Label><Input value={values.college_name} onChange={(e) => onChange({ ...values, college_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Address</Label><Textarea value={values.address} onChange={(e) => onChange({ ...values, address: e.target.value })} className="mt-1" placeholder="Optional" rows={2} /></div>
      <div className="border-t pt-3 space-y-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Documents</p>
        <FileUploadField label="Photo" icon={Camera} file={photoFile} onFileChange={setPhotoFile} inputRef={photoRef} existingUrl={isEdit ? editStudent?.photo_url : null} />
        <FileUploadField label="Payment Receipt" icon={CreditCard} file={receiptFile} onFileChange={setReceiptFile} inputRef={receiptRef} existingUrl={isEdit ? editStudent?.payment_receipt_url : null} />
        <FileUploadField label="Aadhaar Card" icon={FileText} file={aadhaarFile} onFileChange={setAadhaarFile} inputRef={aadhaarRef} existingUrl={isEdit ? editStudent?.aadhaar_url : null} />
      </div>
    </div>
  );

  return (
    <AdminLayout title="Students">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Students</h1>
          <p className="text-xs text-muted-foreground -mt-1 ml-12">Manage student records only (not teachers)</p>
          <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV} disabled={!filtered?.length}>
            <Download className="w-4 h-4" /> Export
          </Button>
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetAddDialog(); }}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><UserPlus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-hidden p-0 sm:max-w-md flex flex-col">
              <DialogHeader className="px-5 pt-5 pb-3 border-b">
                <DialogTitle>Add New Student</DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Step {addStep} of 3 · {addStep === 1 ? 'Identity' : addStep === 2 ? 'Academic' : 'Documents'}
                </p>
                <div className="flex items-center gap-1.5 mt-3">
                  {[1, 2, 3].map(n => (
                    <div key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${n <= addStep ? 'bg-accent' : 'bg-muted'}`} />
                  ))}
                </div>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={addStep}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    {addStep === 1 && (
                      <>
                        <div>
                          <Label>Name *</Label>
                          <Input
                            value={form.name}
                            onChange={(e) => { setForm({ ...form, name: e.target.value }); if (addErrors["name"]) setAddErrors({ ...addErrors, name: '' }); }}
                            className="mt-1 h-11"
                            placeholder="Student full name"
                            autoFocus
                          />
                          {addErrors["name"] && <p className="text-xs text-destructive mt-1">{addErrors["name"]}</p>}
                        </div>
                        <div>
                          <Label>Father's Name</Label>
                          <Input value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="mt-1 h-11" placeholder="Optional" />
                        </div>
                        <FileUploadField label="Photo" icon={Camera} file={photoFile} onFileChange={setPhotoFile} inputRef={photoRef} existingUrl={null} />
                      </>
                    )}

                    {addStep === 2 && (
                      <>
                        <div><Label>Class</Label><Input value={form.class_name} onChange={(e) => setForm({ ...form, class_name: e.target.value })} className="mt-1 h-11" placeholder="e.g., 12th, BSc" /></div>
                        <div><Label>Course</Label><Input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="mt-1 h-11" placeholder="e.g., NEET, JEE" /></div>
                        <div><Label>College</Label><Input value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} className="mt-1 h-11" placeholder="College / school name" /></div>
                        <div><Label>Mobile</Label><Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 h-11" type="tel" inputMode="numeric" placeholder="10-digit number" /></div>
                      </>
                    )}

                    {addStep === 3 && (
                      <>
                        <div><Label>Address</Label><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1" rows={2} placeholder="Optional" /></div>
                        <FileUploadField label="Aadhaar Card" icon={FileText} file={aadhaarFile} onFileChange={setAadhaarFile} inputRef={aadhaarRef} existingUrl={null} />
                        <FileUploadField label="Payment Receipt" icon={CreditCard} file={receiptFile} onFileChange={setReceiptFile} inputRef={receiptRef} existingUrl={null} />
                        <p className="text-[11px] text-muted-foreground">All optional — you can add later by editing the student.</p>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Sticky bottom CTA */}
              <div className="border-t bg-background px-5 py-3 flex items-center gap-2">
                <Button
                  variant="outline"
                  className="flex-1 h-11"
                  onClick={() => setAddStep(Math.max(1, addStep - 1))}
                  disabled={addStep === 1 || addMutation.isPending}
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                {addStep === 1 && (
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || !form.name.trim()}>
                    Save & finish later
                  </Button>
                )}
                {addStep < 3 ? (
                  <Button className="flex-1 h-11" onClick={handleAddNext}>
                    Next <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button className="flex-1 h-11" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || !form.name.trim()}>
                    {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : (<><Check className="w-4 h-4 mr-1" /> Save</>)}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, mobile, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11" />
        </div>

        {isLoading ? (
          <ListSkeleton count={5} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">No students found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((student) => (
              <Card key={student.id} className="border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewStudent(student)}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Avatar className="h-10 w-10 shrink-0">
                        {student.photo_url ? <AvatarImage src={student.photo_url} alt={student.name} /> : null}
                        <AvatarFallback className="bg-accent/10 text-accent text-sm font-semibold">{student.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground truncate">{student.name}</p>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent/10 text-accent shrink-0 flex items-center gap-0.5">
                            <Hash className="w-2.5 h-2.5" />{student.unique_id}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-muted-foreground">
                          {student.mobile && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{student.mobile}</span>}
                          {student.class_name && <span>Class: {student.class_name}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => downloadIdCard(student)} title="ID Card"><IdCard className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditStudent(student); setPhotoFile(null); setReceiptFile(null); setAadhaarFile(null); }}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm('Delete this student?')) deleteMutation.mutate(student.id); }}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* View Student Detail Dialog */}
        <Dialog open={!!viewStudent} onOpenChange={() => setViewStudent(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Student Details</DialogTitle></DialogHeader>
            {viewStudent && (
              <div className="space-y-4 mt-2">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    {viewStudent.photo_url ? <AvatarImage src={viewStudent.photo_url} /> : null}
                    <AvatarFallback className="bg-accent/10 text-accent text-xl font-bold">{viewStudent.name.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{viewStudent.name}</h3>
                    <span className="text-xs font-mono text-accent">#{viewStudent.unique_id}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {viewStudent.father_name && <div><p className="text-muted-foreground text-xs">Father's Name</p><p className="font-medium">{viewStudent.father_name}</p></div>}
                  {viewStudent.mobile && <div><p className="text-muted-foreground text-xs">Mobile</p><p className="font-medium">{viewStudent.mobile}</p></div>}
                  {viewStudent.class_name && <div><p className="text-muted-foreground text-xs">Class</p><p className="font-medium">{viewStudent.class_name}</p></div>}
                  {viewStudent.course && <div><p className="text-muted-foreground text-xs">Course</p><p className="font-medium">{viewStudent.course}</p></div>}
                  {viewStudent.college_name && <div className="col-span-2"><p className="text-muted-foreground text-xs">College</p><p className="font-medium">{viewStudent.college_name}</p></div>}
                  {viewStudent.address && <div className="col-span-2"><p className="text-muted-foreground text-xs">Address</p><p className="font-medium">{viewStudent.address}</p></div>}
                </div>
                {(viewStudent.payment_receipt_url || viewStudent.aadhaar_url) && (
                  <div className="border-t pt-3 space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Documents</p>
                    <div className="flex flex-wrap gap-2">
                      {viewStudent.payment_receipt_url && (
                        <a href={viewStudent.payment_receipt_url} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm" className="gap-1 text-xs"><CreditCard className="w-3.5 h-3.5" /> Payment Receipt</Button>
                        </a>
                      )}
                      {viewStudent.aadhaar_url && (
                        <a href={viewStudent.aadhaar_url} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm" className="gap-1 text-xs"><FileText className="w-3.5 h-3.5" /> Aadhaar Card</Button>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={!!editStudent} onOpenChange={() => { setEditStudent(null); setPhotoFile(null); setReceiptFile(null); setAadhaarFile(null); }}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Edit Student</DialogTitle></DialogHeader>
            {editStudent && (
              <>
                <FormFields
                  values={{
                    name: editStudent.name,
                    father_name: editStudent.father_name || '',
                    mobile: editStudent.mobile || '',
                    address: editStudent.address || '',
                    class_name: editStudent.class_name || '',
                    course: editStudent.course || '',
                    college_name: editStudent.college_name || '',
                  }}
                  onChange={(v) => setEditStudent({ ...editStudent, ...v })}
                  isEdit
                />
                <Button className="w-full mt-2" onClick={() => updateMutation.mutate(editStudent)} disabled={updateMutation.isPending || !editStudent.name.trim()}>
                  {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ID Card Dialog */}
        <Dialog open={!!idCardStudent} onOpenChange={() => setIdCardStudent(null)}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>Student ID Card</DialogTitle></DialogHeader>
            {idCardStudent && (
              <div id="id-card" className="bg-gradient-to-br from-accent/10 to-primary/10 border-2 border-accent/30 rounded-2xl p-5 text-center space-y-3">
                <div className="flex justify-center">
                  <Avatar className="h-20 w-20 border-2 border-accent">
                    {idCardStudent.photo_url ? <AvatarImage src={idCardStudent.photo_url} /> : null}
                    <AvatarFallback className="bg-accent/20 text-accent text-2xl font-bold">{idCardStudent.name.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">{idCardStudent.name}</h3>
                  <p className="text-xs font-mono text-accent font-semibold">#{idCardStudent.unique_id}</p>
                </div>
                {idCardStudent.class_name && <p className="text-sm text-muted-foreground">Class: {idCardStudent.class_name}</p>}
                {idCardStudent.course && <p className="text-sm text-muted-foreground">{idCardStudent.course}</p>}
                {idCardStudent.college_name && <p className="text-sm text-muted-foreground">{idCardStudent.college_name}</p>}
                <div className="flex justify-center pt-2">
                  <QRCodeSVG value={`navadhyay:student:${idCardStudent.unique_id}`} size={100} />
                </div>
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-widest">Navadhyay</p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default Students;
