import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Crop, Upload } from 'lucide-react';
import ImageCropDialog from '@/components/ImageCropDialog';

interface EarnApp {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  play_store_link: string | null;
  category: string;
  tags: string[];
  meta_info: string | null;
  is_active: boolean;
  created_by: string;
}

export const EARN_CATEGORIES = [
  { value: 'browser',    label: 'Browser' },
  { value: 'apk',        label: 'APK' },
  { value: 'surveys',    label: 'Surveys' },
  { value: 'microtasks', label: 'Microtasks' },
  { value: 'cashback',   label: 'Cashback' },
  { value: 'financial',  label: 'Financial' },
  { value: 'gaming',     label: 'Gaming' },
  { value: 'freelance',  label: 'Freelance' },
  { value: 'other',      label: 'Other' },
  { value: '18+',        label: '18+' },
];

const emptyForm = { name: '', logo_url: '', description: '', play_store_link: '', category: 'browser', tags: '', meta_info: '', is_active: true };

const ManageEarnApps = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showAll, setShowAll] = useState(true);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['admin-earn-apps'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('earn_apps')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as EarnApp[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        logo_url: form.logo_url || null,
        description: form.description || null,
        play_store_link: form.play_store_link || null,
        category: form.category,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        meta_info: form.meta_info || null,
        is_active: form.is_active,
        created_by: user!.id,
      };
      if (editingId) {
        const { error } = await supabase.from('earn_apps').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('earn_apps').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-earn-apps'] });
      qc.invalidateQueries({ queryKey: ['earn-apps'] });
      toast({ title: editingId ? 'App updated' : 'App added' });
      closeDialog();
    },
    onError: () => toast({ title: 'Error saving app', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('earn_apps').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-earn-apps'] });
      qc.invalidateQueries({ queryKey: ['earn-apps'] });
      toast({ title: 'App deleted' });
    },
  });

  const openEdit = (app: EarnApp) => {
    setEditingId(app.id);
    setForm({
      name: app.name,
      logo_url: app.logo_url || '',
      description: app.description || '',
      play_store_link: app.play_store_link || '',
      category: app.category,
      tags: app.tags?.join(', ') || '',
      meta_info: app.meta_info || '',
      is_active: app.is_active,
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleFile = (f: File | null) => {
    if (!f) return;
    setCropFile(f);
  };

  const handleCropped = async (blob: Blob) => {
    setUploading(true);
    try {
      const path = `earn-apps/${user!.id}/${Date.now()}.jpg`;
      const { error } = await supabase.storage.from('library-images').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (error) throw error;
      const { data } = supabase.storage.from('library-images').getPublicUrl(path);
      setForm(f => ({ ...f, logo_url: data.publicUrl }));
      toast({ title: 'Logo uploaded' });
    } catch (e: any) {
      toast({ title: 'Upload failed', description: e.message, variant: 'destructive' });
    } finally {
      setUploading(false);
      setCropFile(null);
    }
  };

  const filteredApps = showAll ? apps : apps.filter(a => a.is_active);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Earn Apps</h1>
            <p className="text-sm text-muted-foreground">Manage earning opportunities for students</p>
          </div>
          <Button onClick={openNew} size="sm" className="gap-1"><Plus className="w-4 h-4" /> Add App</Button>
        </div>

        <div className="flex items-center gap-2">
          <Switch checked={showAll} onCheckedChange={setShowAll} />
          <span className="text-sm text-muted-foreground">Show all (incl. inactive)</span>
        </div>

        <div className="rounded-lg border border-border overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>App</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
              ) : filteredApps.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No apps yet</TableCell></TableRow>
              ) : (
                filteredApps.map(app => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {app.logo_url ? (
                          <img src={app.logo_url} alt="" className="w-8 h-8 rounded-lg object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-xs font-bold">{app.name[0]}</div>
                        )}
                        <div>
                          <p className="font-medium text-sm">{app.name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]">{app.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{app.category}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {app.tags?.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={app.is_active ? 'default' : 'secondary'} className="text-xs">
                        {app.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(app)}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(app.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={v => !v && closeDialog()}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit App' : 'Add New App'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>App Name *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. mCent Browser" />
              </div>

              {/* Logo upload with crop */}
              <div>
                <Label>App Logo</Label>
                <div className="flex items-center gap-3 mt-1">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted flex items-center justify-center border border-border shrink-0">
                    {form.logo_url ? (
                      <img src={form.logo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFile(e.target.files?.[0] || null)}
                    />
                    <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                      <Upload className="w-3.5 h-3.5 mr-1" /> {form.logo_url ? 'Change' : 'Upload'}
                    </Button>
                    {form.logo_url && (
                      <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                        <Crop className="w-3.5 h-3.5 mr-1" /> Re-crop
                      </Button>
                    )}
                  </div>
                </div>
                <Input
                  className="mt-2 text-xs"
                  value={form.logo_url}
                  onChange={e => setForm(f => ({ ...f, logo_url: e.target.value }))}
                  placeholder="Or paste a logo URL"
                />
              </div>

              <div>
                <Label>Play Store / Download Link</Label>
                <Input value={form.play_store_link} onChange={e => setForm(f => ({ ...f, play_store_link: e.target.value }))} placeholder="https://play.google.com/..." />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description (3 lines max)" rows={3} />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EARN_CATEGORIES.map(c => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tags (comma-separated)</Label>
                <Input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="referral, cashback, gaming" />
              </div>
              <div>
                <Label>Meta Info</Label>
                <Input value={form.meta_info} onChange={e => setForm(f => ({ ...f, meta_info: e.target.value }))} placeholder="Additional info" />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
                <Label>Active</Label>
              </div>
              <Button className="w-full" disabled={!form.name || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                {saveMutation.isPending ? 'Saving...' : editingId ? 'Update App' : 'Add App'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <ImageCropDialog
          open={!!cropFile}
          file={cropFile}
          aspect={1}
          onClose={() => setCropFile(null)}
          onCropped={handleCropped}
          title="Crop app logo (square)"
        />
      </div>
    </AdminLayout>
  );
};

export default ManageEarnApps;
