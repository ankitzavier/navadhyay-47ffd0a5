import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import AdminLayout from '@/components/AdminLayout';
import { ScanLine, LogIn, LogOut, CheckCircle2, XCircle, Keyboard, QrCode, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';

const Scanner = () => {
  const { data: library } = useLibrary();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const initialMode = searchParams.get('mode') || 'entry';
  const [isEntryMode, setIsEntryMode] = useState(initialMode === 'entry');
  const mode = isEntryMode ? 'entry' : 'exit';
  const [scanResult, setScanResult] = useState<any>(null);
  const [manualCode, setManualCode] = useState('');
  const [useManual, setUseManual] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showMasterQR, setShowMasterQR] = useState(false);
  const scannerRef = useRef<HTMLDivElement>(null);

  const processCode = async (code: string) => {
    if (!library || processing) return;
    setProcessing(true);
    try {
      const { data: member, error: memberErr } = await supabase.from('members').select('*').eq('unique_code', code).eq('library_id', library.id).maybeSingle();
      if (memberErr || !member) { setScanResult({ success: false, message: 'Member not found' }); setProcessing(false); return; }
      if (mode === 'entry') {
        const { data: existing } = await supabase.from('attendance_logs').select('id').eq('member_id', member.id).is('exit_time', null).maybeSingle();
        if (existing) { setScanResult({ success: false, message: `${member.name} is already checked in` }); setProcessing(false); return; }
        const { data: seat } = await supabase.from('seats').select('*').eq('library_id', library.id).eq('is_occupied', false).limit(1).maybeSingle();
        await supabase.from('attendance_logs').insert({ member_id: member.id, library_id: library.id, seat_number: seat?.seat_number ?? null });
        if (seat) { await supabase.from('seats').update({ is_occupied: true, current_member_id: member.id }).eq('id', seat.id); }
        setScanResult({ success: true, message: `${member.name} checked in`, detail: seat ? `Seat #${seat.seat_number}` : 'No seat assigned' });
        // Auto-switch to exit mode after successful entry
        setIsEntryMode(false);
      } else {
        const { data: log } = await supabase.from('attendance_logs').select('*').eq('member_id', member.id).is('exit_time', null).maybeSingle();
        if (!log) { setScanResult({ success: false, message: `${member.name} is not checked in` }); setProcessing(false); return; }
        const now = new Date(); const entry = new Date(log.entry_time); const durationMinutes = Math.round((now.getTime() - entry.getTime()) / 60000);
        await supabase.from('attendance_logs').update({ exit_time: now.toISOString(), duration_minutes: durationMinutes }).eq('id', log.id);
        if (log.seat_number) { await supabase.from('seats').update({ is_occupied: false, current_member_id: null }).eq('library_id', library.id).eq('seat_number', log.seat_number); }
        if (library.pricing_model !== 'monthly' && library.hourly_rate) {
          const hours = Math.ceil(durationMinutes / 60); const amount = hours * Number(library.hourly_rate);
          await supabase.from('billing_records').insert({ member_id: member.id, library_id: library.id, amount, billing_type: 'hourly', description: `${hours}h session` });
        }
        setScanResult({ success: true, message: `${member.name} checked out`, detail: `Duration: ${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m` });
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['seats'] });
    } catch (err: any) { setScanResult({ success: false, message: err.message }); } finally { setProcessing(false); }
  };

  useEffect(() => {
    if (useManual || !scannerRef.current) return;
    let html5QrCode: any;
    const initScanner = async () => {
      const { Html5Qrcode } = await import('html5-qrcode');
      html5QrCode = new Html5Qrcode('qr-reader');
      try { await html5QrCode.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 250 } }, (text: string) => { html5QrCode.stop(); processCode(text); }, () => {}); }
      catch { toast.error('Camera access denied. Use manual entry.'); setUseManual(true); }
    };
    initScanner();
    return () => { try { html5QrCode?.getState?.() === 2 && html5QrCode?.stop?.().catch(() => {}); } catch {} };
  }, [useManual, library]);

  return (
    <AdminLayout title={mode === 'entry' ? 'Scan Entry' : 'Scan Exit'}>
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Scanner</h1>
          <Button variant="outline" size="sm" onClick={() => setUseManual(!useManual)} className="gap-1">
            {useManual ? <ScanLine className="w-4 h-4" /> : <Keyboard className="w-4 h-4" />}
            {useManual ? 'Camera' : 'Manual'}
          </Button>
        </div>
        <div className="hidden md:flex justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1"><ArrowLeft className="w-4 h-4" /> Back</Button>
          <Button variant="outline" size="sm" onClick={() => setUseManual(!useManual)} className="gap-1">
            {useManual ? <ScanLine className="w-4 h-4" /> : <Keyboard className="w-4 h-4" />}
            {useManual ? 'Camera' : 'Manual'}
          </Button>
        </div>

        {/* Entry/Exit Toggle */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isEntryMode ? <LogIn className="w-5 h-5 text-success" /> : <LogOut className="w-5 h-5 text-destructive" />}
                <div>
                  <p className="font-medium text-foreground text-sm">{isEntryMode ? 'Entry Mode' : 'Exit Mode'}</p>
                  <p className="text-[10px] text-muted-foreground">{isEntryMode ? 'Scanning for check-in' : 'Scanning for check-out'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">{isEntryMode ? 'Entry' : 'Exit'}</Label>
                <Switch checked={!isEntryMode} onCheckedChange={(checked) => { setIsEntryMode(!checked); setScanResult(null); }} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Master QR Code */}
        <Card className="border-0 shadow-sm mb-4 cursor-pointer" onClick={() => setShowMasterQR(!showMasterQR)}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><QrCode className="w-5 h-5 text-primary" /></div>
                <div>
                  <p className="font-medium text-foreground text-sm">Library Master QR</p>
                  <p className="text-xs text-muted-foreground">Students scan this to check in/out</p>
                </div>
              </div>
            </div>
            {showMasterQR && library && (
              <div className="flex flex-col items-center pt-4 mt-4 border-t border-border">
                <div className="bg-background p-4 rounded-2xl shadow-inner"><QRCodeSVG value={`navadhyay:${library.id}`} size={180} /></div>
                <p className="text-xs text-muted-foreground mt-3">Display this QR at the library entrance</p>
              </div>
            )}
          </CardContent>
        </Card>

        {useManual ? (
          <Card className="border-0 shadow-sm mb-6"><CardContent className="p-4 space-y-3">
            <p className="text-sm text-muted-foreground">Enter member's unique code:</p>
            <div className="flex gap-2">
              <Input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="e.g., a1b2c3d4" className="h-12 font-mono" />
              <Button className="h-12 px-6" onClick={() => { if (manualCode) processCode(manualCode); }} disabled={processing || !manualCode}>Go</Button>
            </div>
          </CardContent></Card>
        ) : (
          <Card className="border-0 shadow-sm mb-6 overflow-hidden"><CardContent className="p-0"><div id="qr-reader" ref={scannerRef} className="w-full" /></CardContent></Card>
        )}

        {scanResult && (
          <Card className={`border-0 shadow-sm animate-fade-in ${scanResult.success ? 'bg-success/5' : 'bg-destructive/5'}`}>
            <CardContent className="p-6 text-center">
              {scanResult.success ? <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" /> : <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />}
              <p className="text-lg font-semibold text-foreground">{scanResult.message}</p>
              {scanResult.detail && <p className="text-sm text-muted-foreground mt-1">{scanResult.detail}</p>}
              <Button variant="outline" className="mt-4" onClick={() => { setScanResult(null); setManualCode(''); }}>Scan Another</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
};

export default Scanner;
