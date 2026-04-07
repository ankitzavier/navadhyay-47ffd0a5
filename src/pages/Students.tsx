import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { UserPlus, Search, Phone, Trash2, Edit, Loader2, ArrowLeft, GraduationCap, Hash } from 'lucide-react';
import { toast } from 'sonner';

const emptyForm = { name: '', father_name: '', mobile: '', address: '', class_name: '', course: '', college_name: '' };

const Students = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);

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
      const { error } = await supabase.from('students').insert({
        library_id: library.id,
        name: data.name,
        father_name: data.father_name || null,
        mobile: data.mobile || null,
        address: data.address || null,
        class_name: data.class_name || null,
        course: data.course || null,
        college_name: data.college_name || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setDialogOpen(false);
      setForm(emptyForm);
      toast.success('Student added!');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase.from('students').update({
        name: data.name,
        father_name: data.father_name || null,
        mobile: data.mobile || null,
        address: data.address || null,
        class_name: data.class_name || null,
        course: data.course || null,
        college_name: data.college_name || null,
      }).eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setEditStudent(null);
      toast.success('Student updated!');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Student removed');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const filtered = students?.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.mobile && s.mobile.includes(search)) ||
    s.unique_id.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const FormFields = ({ values, onChange }: { values: typeof form; onChange: (v: typeof form) => void }) => (
    <div className="space-y-3 mt-2">
      <div><Label>Name *</Label><Input value={values.name} onChange={(e) => onChange({ ...values, name: e.target.value })} className="mt-1" placeholder="Student name" /></div>
      <div><Label>Father's Name</Label><Input value={values.father_name} onChange={(e) => onChange({ ...values, father_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Mobile</Label><Input value={values.mobile} onChange={(e) => onChange({ ...values, mobile: e.target.value })} className="mt-1" type="tel" placeholder="Optional" /></div>
      <div><Label>Class</Label><Input value={values.class_name} onChange={(e) => onChange({ ...values, class_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Course</Label><Input value={values.course} onChange={(e) => onChange({ ...values, course: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>College</Label><Input value={values.college_name} onChange={(e) => onChange({ ...values, college_name: e.target.value })} className="mt-1" placeholder="Optional" /></div>
      <div><Label>Address</Label><Textarea value={values.address} onChange={(e) => onChange({ ...values, address: e.target.value })} className="mt-1" placeholder="Optional" rows={2} /></div>
    </div>
  );

  return (
    <AdminLayout title="Students">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Students</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><UserPlus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Add New Student</DialogTitle></DialogHeader>
              <FormFields values={form} onChange={setForm} />
              <Button className="w-full mt-2" onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || !form.name.trim()}>
                {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Student'}
              </Button>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, mobile, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11" />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">No students found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((student) => (
              <Card key={student.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground truncate">{student.name}</p>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent/10 text-accent shrink-0 flex items-center gap-0.5">
                          <Hash className="w-2.5 h-2.5" />{student.unique_id}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-muted-foreground">
                        {student.father_name && <span>Father: {student.father_name}</span>}
                        {student.mobile && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{student.mobile}</span>}
                        {student.class_name && <span>Class: {student.class_name}</span>}
                        {student.course && <span>{student.course}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${student.status === 'active' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>{student.status}</span>
                        {student.college_name && <span className="text-[10px] text-muted-foreground truncate">{student.college_name}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditStudent(student)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm('Delete this student?')) deleteMutation.mutate(student.id); }}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!editStudent} onOpenChange={() => setEditStudent(null)}>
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
                />
                <Button className="w-full mt-2" onClick={() => updateMutation.mutate(editStudent)} disabled={updateMutation.isPending || !editStudent.name.trim()}>
                  {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default Students;
