import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { QRCodeSVG } from 'qrcode.react';
import { LogIn, LogOut, Clock, BookOpen, Loader2 } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const StudentScanner = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedMembership, setSelectedMembership] = useState<string | null>(null);

  const { data: memberships, isLoading } = useQuery({
    queryKey: ['student-memberships-scanner', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*, libraries(name, address)')
        .eq('student_user_id', user!.id)
        .eq('status', 'approved');
      return data || [];
    },
    enabled: !!user,
  });

  // Check open attendance for selected membership
  const activeMembership = memberships?.find((m: any) => m.id === selectedMembership) || memberships?.[0];

  const { data: openAttendance } = useQuery({
    queryKey: ['open-attendance', activeMembership?.unique_code],
    queryFn: async () => {
      if (!activeMembership) return null;
      // Find member by unique_code in the library
      const { data: member } = await supabase
        .from('members')
        .select('id')
        .eq('unique_code', activeMembership.unique_code)
        .eq('library_id', activeMembership.library_id)
        .maybeSingle();
      if (!member) return null;
      const { data } = await supabase
        .from('attendance_logs')
        .select('*')
        .eq('member_id', member.id)
        .eq('library_id', activeMembership.library_id)
        .is('exit_time', null)
        .order('entry_time', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!activeMembership,
    refetchInterval: 10000,
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!activeMembership) throw new Error('No membership');
      // Find or we need member_id
      const { data: member } = await supabase
        .from('members')
        .select('id')
        .eq('unique_code', activeMembership.unique_code)
        .eq('library_id', activeMembership.library_id)
        .maybeSingle();
      if (!member) throw new Error('Member record not found. Please contact the library admin.');
      const { error } = await supabase.from('attendance_logs').insert({
        member_id: member.id,
        library_id: activeMembership.library_id,
        entry_time: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['open-attendance'] });
      toast.success('Checked in! 🎉');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const checkOutMutation = useMutation({
    mutationFn: async () => {
      if (!openAttendance) throw new Error('No open attendance');
      const now = new Date();
      const entry = new Date(openAttendance.entry_time);
      const durationMinutes = Math.round((now.getTime() - entry.getTime()) / 60000);
      const { error } = await supabase.from('attendance_logs')
        .update({ exit_time: now.toISOString(), duration_minutes: durationMinutes })
        .eq('id', openAttendance.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['open-attendance'] });
      toast.success('Checked out! See you next time 👋');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const isCheckedIn = !!openAttendance;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-8 max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-1">Scanner</h1>
        <p className="text-sm text-muted-foreground mb-6">Your QR code & attendance</p>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : !memberships || memberships.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground mb-1">No active membership</p>
            <p className="text-xs text-muted-foreground">Join a library first to get your QR code</p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
            {/* Library selector if multiple */}
            {memberships.length > 1 && (
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                {memberships.map((m: any) => (
                  <button key={m.id} onClick={() => setSelectedMembership(m.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      (selectedMembership || memberships[0]?.id) === m.id
                        ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {m.libraries?.name}
                  </button>
                ))}
              </div>
            )}

            <Card className="border-0 shadow-lg overflow-hidden">
              <div className={`p-4 ${isCheckedIn ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-accent to-accent/80'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white">
                    <BookOpen className="w-5 h-5" />
                    <span className="font-bold">{activeMembership?.libraries?.name}</span>
                  </div>
                  <Badge className="bg-white/20 text-white border-0 text-[10px]">
                    {isCheckedIn ? '🟢 Checked In' : 'Ready'}
                  </Badge>
                </div>
              </div>
              <CardContent className="p-6">
                {/* QR Code */}
                <div className="flex flex-col items-center py-4">
                  <div className="bg-background p-4 rounded-2xl shadow-inner">
                    <QRCodeSVG value={activeMembership?.unique_code || ''} size={160} />
                  </div>
                  <p className="text-sm font-mono text-muted-foreground mt-3 bg-muted px-4 py-1.5 rounded-lg">
                    #{activeMembership?.unique_code}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-2">Show this QR code at the library entrance</p>
                </div>

                {/* Check in/out button */}
                <div className="mt-4">
                  {isCheckedIn ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>Checked in at {new Date(openAttendance.entry_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <Button className="w-full h-12 bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        onClick={() => checkOutMutation.mutate()} disabled={checkOutMutation.isPending}>
                        {checkOutMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogOut className="w-4 h-4 mr-2" /> Check Out</>}
                      </Button>
                    </div>
                  ) : (
                    <Button className="w-full h-12" onClick={() => checkInMutation.mutate()} disabled={checkInMutation.isPending}>
                      {checkInMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogIn className="w-4 h-4 mr-2" /> Self Check-In</>}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentScanner;
