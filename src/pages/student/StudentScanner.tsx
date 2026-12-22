import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, BookOpen, Loader2, ArrowLeft, Camera, QrCode, LogIn, LogOut } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import { toast } from 'sonner';
import { triggerHaptic } from '@/hooks/usePullToRefresh';
import { motion } from 'framer-motion';
import { useNavigate } from '@/lib/router-compat';

const StudentScanner = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedMembership, setSelectedMembership] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [isEntryMode, setIsEntryMode] = useState(true);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<any>(null);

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

  const activeMembership = memberships?.find((m: any) => m.id === selectedMembership) || memberships?.[0];

  const { data: openAttendance } = useQuery({
    queryKey: ['open-attendance', activeMembership?.unique_code],
    queryFn: async () => {
      if (!activeMembership) return null;
      const { data: member } = await supabase
        .from('members').select('id')
        .eq('unique_code', activeMembership.unique_code)
        .eq('library_id', activeMembership.library_id)
        .maybeSingle();
      if (!member) return null;
      const { data } = await supabase
        .from('attendance_logs').select('*')
        .eq('member_id', member.id).eq('library_id', activeMembership.library_id)
        .is('exit_time', null).order('entry_time', { ascending: false }).limit(1).maybeSingle();
      return data;
    },
    enabled: !!activeMembership,
    refetchInterval: 10000,
  });

  const isCheckedIn = !!openAttendance;

  // Sync entry/exit toggle with actual status
  useEffect(() => {
    setIsEntryMode(!isCheckedIn);
  }, [isCheckedIn]);

  const handleScanResult = async (scannedText: string) => {
    if (!activeMembership) return;
    const match = scannedText.match(/^navadhyay:(.+)$/);
    if (!match) { toast.error('Invalid QR code'); return; }
    const libraryId = match[1];
    if (libraryId !== activeMembership.library_id) { toast.error('This QR is for a different library'); return; }

    const { data: member } = await supabase.from('members').select('id')
      .eq('unique_code', activeMembership.unique_code).eq('library_id', libraryId).maybeSingle();
    if (!member) { toast.error('Member record not found. Contact library admin.'); return; }

    if (!isEntryMode && openAttendance) {
      // Check out
      const now = new Date();
      const entry = new Date(openAttendance.entry_time);
      const durationMinutes = Math.round((now.getTime() - entry.getTime()) / 60000);
      const { error } = await supabase.from('attendance_logs')
        .update({ exit_time: now.toISOString(), duration_minutes: durationMinutes })
        .eq('id', openAttendance.id);
      if (error) { toast.error(error.message); return; }
      toast.success('Checked out! See you next time 👋');
      triggerHaptic([100, 50, 100]);
    } else {
      // Check in
      const { error } = await supabase.from('attendance_logs').insert({
        member_id: member.id, library_id: libraryId, entry_time: new Date().toISOString(),
      });
      if (error) { toast.error(error.message); return; }
      toast.success('Checked in! 🎉');
      triggerHaptic([200, 100, 200]);
    }
    queryClient.invalidateQueries({ queryKey: ['open-attendance'] });
    setShowCamera(false);
  };

  useEffect(() => {
    if (!showCamera || !scannerRef.current) return;
    let cancelled = false;
    const initScanner = async () => {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (cancelled) return;
      const scanner = new Html5Qrcode('student-qr-reader');
      html5QrCodeRef.current = scanner;
      try {
        await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 250 } },
          (text: string) => {
            try { scanner.stop().catch(() => {}); } catch {}
            html5QrCodeRef.current = null;
            handleScanResult(text);
          }, () => {});
      } catch { toast.error('Camera access denied'); setShowCamera(false); }
    };
    initScanner();
    return () => {
      cancelled = true;
      const s = html5QrCodeRef.current;
      if (s) {
        try { s.getState?.() === 2 && s.stop?.().catch(() => {}); } catch {}
        html5QrCodeRef.current = null;
      }
    };
  }, [showCamera, activeMembership, isEntryMode]);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">Scanner</h1>
            <p className="text-sm text-muted-foreground">Scan library QR to check in/out</p>
          </div>
          {memberships && memberships.length > 0 && (
            <Button size="sm" className="gap-1.5 h-9" onClick={() => setShowCamera(true)}>
              <Camera className="w-4 h-4" /> Scan
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : !memberships || memberships.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground mb-1">No active membership</p>
            <p className="text-xs text-muted-foreground">Join a library first to use the scanner</p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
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

            {/* Entry/Exit Toggle - same as admin */}
            <Card className="border-0 shadow-xs mb-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isEntryMode ? <LogIn className="w-5 h-5 text-green-500" /> : <LogOut className="w-5 h-5 text-destructive" />}
                    <div>
                      <p className="font-medium text-foreground text-sm">{isEntryMode ? 'Entry Mode' : 'Exit Mode'}</p>
                      <p className="text-[10px] text-muted-foreground">{isEntryMode ? 'Scan to check in' : 'Scan to check out'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs text-muted-foreground">{isEntryMode ? 'Entry' : 'Exit'}</Label>
                    <Switch checked={!isEntryMode} onCheckedChange={(checked) => setIsEntryMode(!checked)} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Status Card */}
            <Card className="border-0 shadow-lg overflow-hidden mb-4">
              <div className={`p-4 ${isCheckedIn ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-accent to-accent/80'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white">
                    <BookOpen className="w-5 h-5" />
                    <span className="font-bold">{activeMembership?.libraries?.name}</span>
                  </div>
                  <Badge className="bg-white/20 text-white border-0 text-[10px]">
                    {isCheckedIn ? '🟢 Checked In' : '⚪ Not Checked In'}
                  </Badge>
                </div>
              </div>
              <CardContent className="p-4">
                {isCheckedIn && openAttendance && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-3">
                    <Clock className="w-4 h-4" />
                    <span>Since {new Date(openAttendance.entry_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                )}

                <Button className="w-full h-14 text-base gap-2" variant={!isEntryMode ? 'destructive' : 'default'} onClick={() => setShowCamera(true)}>
                  <Camera className="w-5 h-5" />
                  {isEntryMode ? 'Scan Library QR to Check In' : 'Scan to Check Out'}
                </Button>
              </CardContent>
            </Card>

            {/* Camera Scanner */}
            {showCamera && (
              <div className="fixed inset-0 z-50 bg-black flex flex-col">
                <div className="flex items-center justify-between p-4">
                  <p className="text-white font-medium">Point camera at Library QR</p>
                  <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={() => setShowCamera(false)}>✕ Close</Button>
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <div id="student-qr-reader" ref={scannerRef} className="w-full max-w-md" />
                </div>
              </div>
            )}

            {/* Show My QR (for admin to scan) */}
            <Card className="border-0 shadow-xs cursor-pointer" onClick={() => setShowQR(!showQR)}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <QrCode className="w-5 h-5 text-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">My QR Code</p>
                    <p className="text-xs text-muted-foreground">For admin to scan</p>
                  </div>
                </div>
                {showQR && (
                  <div className="flex flex-col items-center pt-4 mt-4 border-t border-border">
                    <div className="bg-background p-4 rounded-2xl shadow-inner">
                      <QRCodeSVG value={activeMembership?.unique_code || ''} size={140} />
                    </div>
                    <p className="text-sm font-mono text-muted-foreground mt-3 bg-muted px-4 py-1.5 rounded-lg">
                      #{activeMembership?.unique_code}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
      {!showCamera && <StudentBottomNav />}
    </div>
  );
};

export default StudentScanner;
