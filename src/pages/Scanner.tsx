import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import AdminLayout from '@/components/AdminLayout';
import CoachMark from '@/components/CoachMark';
import { ScanLine, LogIn, LogOut, CheckCircle2, XCircle, Keyboard, QrCode, ArrowLeft, Camera, ShieldCheck, BadgeCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  cacheScannerMember,
  cacheScannerMembers,
  clearActiveScannerEntry,
  getCachedScannerMember,
  getPendingScannerEvents,
  noteActiveScannerEntry,
  queueOfflineScannerEvent,
  syncOfflineScannerQueue,
} from '@/lib/offlineScannerQueue';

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
  const [inputMode, setInputMode] = useState<'manual' | 'camera' | 'verify'>('manual');
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyLastSyncedAt, setVerifyLastSyncedAt] = useState<Date | null>(null);
  const [verifyNowTick, setVerifyNowTick] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [showMasterQR, setShowMasterQR] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [scannerSyncing, setScannerSyncing] = useState(false);
  const [lastScannerSyncAt, setLastScannerSyncAt] = useState<Date | null>(null);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<any>(null);

  const refreshPendingCount = useCallback(() => {
    setPendingOfflineCount(library ? getPendingScannerEvents(library.id).length : 0);
  }, [library]);

  const syncPendingScannerItems = useCallback(async () => {
    if (!library || !navigator.onLine) return;
    const pending = getPendingScannerEvents(library.id).length;
    refreshPendingCount();
    if (!pending) return;

    setScannerSyncing(true);
    try {
      const result = await syncOfflineScannerQueue({
        libraryId: library.id,
        pricingModel: library.pricing_model,
        hourlyRate: library.hourly_rate,
      });
      refreshPendingCount();
      if (result.synced > 0) {
        setLastScannerSyncAt(new Date());
        toast.success(`${result.synced} offline scan${result.synced > 1 ? 's' : ''} synced`);
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        queryClient.invalidateQueries({ queryKey: ['seats'] });
      }
    } finally {
      setScannerSyncing(false);
    }
  }, [library, queryClient, refreshPendingCount]);

  const runVerify = async () => {
    if (!library || !verifyCode.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const { data: m } = await supabase.from('members').select('*').eq('unique_code', verifyCode.trim()).eq('library_id', library.id).maybeSingle();
      if (!m) {
        setVerifyResult({ ok: false, reason: 'No matching member found in this library' });
      } else {
        const { data: s } = await supabase.from('students').select('*').eq('library_id', library.id).eq('mobile', m.phone).maybeSingle();
        const hasPhoto = !!s?.photo_url;
        const hasAadhaar = !!s?.aadhaar_url;
        const active = m.status === 'active';
        const fullyVerified = hasPhoto && hasAadhaar && active;
        setVerifyResult({ ok: true, member: m, student: s, hasPhoto, hasAadhaar, active, fullyVerified });
      }
      setVerifyLastSyncedAt(new Date());
    } catch (e: any) {
      setVerifyResult({ ok: false, reason: e.message || 'Verification failed' });
    }
    setVerifying(false);
  };

  // Live "synced N sec ago" ticker
  useEffect(() => {
    if (!verifyLastSyncedAt) return;
    const t = setInterval(() => setVerifyNowTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [verifyLastSyncedAt]);

  const formatSyncedAgo = () => {
    if (!verifyLastSyncedAt) return null;
    void verifyNowTick;
    const sec = Math.max(0, Math.floor((Date.now() - verifyLastSyncedAt.getTime()) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    return `${hr}h ago`;
  };

  const formatScannerSyncAgo = () => {
    if (!lastScannerSyncAt) return null;
    void verifyNowTick;
    const sec = Math.max(0, Math.floor((Date.now() - lastScannerSyncAt.getTime()) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    return `${Math.floor(min / 60)}h ago`;
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    if (!library || !isOnline) return;
    supabase
      .from('members')
      .select('id, unique_code, name, phone, status')
      .eq('library_id', library.id)
      .limit(1000)
      .then(({ data }) => {
        if (!data?.length) return;
        cacheScannerMembers(
          data.map((member: any) => ({
            libraryId: library.id,
            memberId: member.id,
            uniqueCode: member.unique_code,
            name: member.name,
            phone: member.phone,
            status: member.status,
          }))
        );
      });
  }, [library, isOnline]);

  useEffect(() => {
    if (isOnline) {
      syncPendingScannerItems();
    }
  }, [isOnline, syncPendingScannerItems]);

  const processCode = async (code: string) => {
    if (!library || processing) return;
    setProcessing(true);
    try {
      const normalizedCode = code.trim();
      let member: any = null;

      if (isOnline) {
        const { data: onlineMember, error: memberErr } = await supabase
          .from('members')
          .select('*')
          .eq('unique_code', normalizedCode)
          .eq('library_id', library.id)
          .maybeSingle();
        if (memberErr) throw memberErr;
        member = onlineMember;
        if (member) {
          cacheScannerMember({
            libraryId: library.id,
            memberId: member.id,
            uniqueCode: member.unique_code,
            name: member.name,
            phone: member.phone,
            status: member.status,
          });
        }
      }

      if (!member) {
        const cachedMember = getCachedScannerMember(library.id, normalizedCode);
        if (cachedMember) {
          member = {
            id: cachedMember.memberId,
            unique_code: cachedMember.uniqueCode,
            name: cachedMember.name,
            phone: cachedMember.phone,
            status: cachedMember.status,
          };
        }
      }

      if (!member) {
        setScanResult({ success: false, message: isOnline ? 'Member not found' : 'Member not found in offline cache' });
        setProcessing(false);
        return;
      }

      if (!isOnline) {
        const queued = queueOfflineScannerEvent({
          action: mode,
          libraryId: library.id,
          memberId: member.id,
          memberCode: member.unique_code,
          memberName: member.name,
        });

        if (!queued.ok) {
          setScanResult({
            success: false,
            message: queued.reason === 'already_active' ? `${member.name} already has an offline entry pending` : `${member.name} has no active offline session`,
          });
          setProcessing(false);
          return;
        }

        refreshPendingCount();
        if (mode === 'entry') setIsEntryMode(false);
        const offlineDuration = queued.event.exitTime
          ? Math.max(1, Math.round((new Date(queued.event.exitTime).getTime() - new Date(queued.event.entryTime).getTime()) / 60000))
          : null;
        setScanResult({
          success: true,
          message: `${member.name} ${mode === 'entry' ? 'saved offline for check-in' : 'saved offline for check-out'}`,
          detail: mode === 'entry'
            ? 'Will sync automatically when internet returns'
            : `Will sync automatically • Duration ${Math.floor((offlineDuration || 0) / 60)}h ${(offlineDuration || 0) % 60}m`,
        });
        setProcessing(false);
        return;
      }

      if (mode === 'entry') {
        const { data: existing } = await supabase.from('attendance_logs').select('id').eq('member_id', member.id).is('exit_time', null).maybeSingle();
        if (existing) { setScanResult({ success: false, message: `${member.name} is already checked in` }); setProcessing(false); return; }
        const { data: seat } = await supabase.from('seats').select('*').eq('library_id', library.id).eq('is_occupied', false).limit(1).maybeSingle();
        await supabase.from('attendance_logs').insert({ member_id: member.id, library_id: library.id, seat_number: seat?.seat_number ?? null });
        if (seat) { await supabase.from('seats').update({ is_occupied: true, current_member_id: member.id }).eq('id', seat.id); }
        noteActiveScannerEntry({ libraryId: library.id, memberId: member.id, memberCode: member.unique_code, memberName: member.name });
        setScanResult({ success: true, message: `${member.name} checked in`, detail: seat ? `Seat #${seat.seat_number}` : 'No seat assigned' });
        setIsEntryMode(false);
      } else {
        const { data: log } = await supabase.from('attendance_logs').select('*').eq('member_id', member.id).is('exit_time', null).maybeSingle();
        if (!log) { setScanResult({ success: false, message: `${member.name} is not checked in` }); setProcessing(false); return; }
        const now = new Date(); const entry = new Date(log.entry_time); const durationMinutes = Math.round((now.getTime() - entry.getTime()) / 60000);
        await supabase.from('attendance_logs').update({ exit_time: now.toISOString(), duration_minutes: durationMinutes }).eq('id', log.id);
        if (log.seat_number) { await supabase.from('seats').update({ is_occupied: false, current_member_id: null }).eq('library_id', library.id).eq('seat_number', log.seat_number); }
        clearActiveScannerEntry(library.id, member.id);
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

  // Camera scanner effect
  useEffect(() => {
    if (inputMode !== 'camera' || !scannerRef.current) return;
    let cancelled = false;
    const initScanner = async () => {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (cancelled) return;
      const scanner = new Html5Qrcode('qr-reader');
      html5QrCodeRef.current = scanner;
      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (text: string) => {
            try { scanner.stop().catch(() => {}); } catch {}
            html5QrCodeRef.current = null;
            processCode(text);
            setInputMode('manual');
          },
          () => {}
        );
      } catch {
        toast.error('Camera access denied. Use manual entry.');
        setInputMode('manual');
      }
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
  }, [inputMode, library]);

  return (
    <AdminLayout title={mode === 'entry' ? 'Scan Entry' : 'Scan Exit'}>
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Scanner</h1>
        </div>
        <div className="hidden md:flex justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1"><ArrowLeft className="w-4 h-4" /> Back</Button>
        </div>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Scanner sync status</p>
                <p className="text-[11px] text-muted-foreground">
                  {isOnline ? 'Online — scans sync instantly' : 'Offline — scans are being queued locally'}
                </p>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-full ${isOnline ? 'bg-green-500/10 text-green-700' : 'bg-amber-500/10 text-amber-700'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">{pendingOfflineCount} pending scan{pendingOfflineCount === 1 ? '' : 's'}</p>
                <p className="text-[11px] text-muted-foreground">
                  {scannerSyncing ? 'Syncing queued scans…' : lastScannerSyncAt ? `Last synced ${formatScannerSyncAgo()}` : 'No offline sync completed yet'}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={syncPendingScannerItems}
                disabled={!isOnline || scannerSyncing || pendingOfflineCount === 0}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scannerSyncing ? 'animate-spin' : ''}`} />
                Sync now
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Input Mode Toggle: Manual / Camera / Verify */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button onClick={() => setInputMode('manual')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all ${inputMode === 'manual' ? 'bg-accent text-accent-foreground shadow-xs' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <Keyboard className="w-4 h-4" /> Manual
          </button>
          <button onClick={() => setInputMode('camera')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all ${inputMode === 'camera' ? 'bg-accent text-accent-foreground shadow-xs' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <Camera className="w-4 h-4" /> Camera
          </button>
          <button onClick={() => { setInputMode('verify'); setVerifyResult(null); }}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all ${inputMode === 'verify' ? 'bg-accent text-accent-foreground shadow-xs' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <ShieldCheck className="w-4 h-4" /> Verify
          </button>
        </div>

        {/* Verify Student Panel */}
        {inputMode === 'verify' && (
          <Card className="border-0 shadow-xs mb-4"><CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <p className="text-sm font-semibold text-foreground">Verify Student Identity</p>
            </div>
            <p className="text-[11px] text-muted-foreground">Read-only check — confirm if a student card is real.</p>
            <div className="flex gap-2">
              <Input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && verifyCode && !verifying) runVerify(); }}
                placeholder="Member code (e.g. ABCD-04-00001)"
                className="h-11 font-mono"
              />
              <Button className="h-11 px-5" disabled={!verifyCode || verifying || !library} onClick={runVerify}>
                {verifying ? '…' : 'Check'}
              </Button>
            </div>
            {(verifyLastSyncedAt || verifying) && (
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                <span>
                  {verifying ? 'Syncing…' : `Last synced: ${formatSyncedAgo()}`}
                </span>
                <button
                  type="button"
                  onClick={runVerify}
                  disabled={verifying || !verifyCode || !library}
                  className="inline-flex items-center gap-1 text-accent hover:text-accent/80 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                >
                  <RefreshCw className={`w-3 h-3 ${verifying ? 'animate-spin' : ''}`} />
                  Retry verification
                </button>
              </div>
            )}
            {verifyResult && (
              <div className={`rounded-xl p-3 mt-2 ${verifyResult.ok ? (verifyResult.fullyVerified ? 'bg-green-500/5 border border-green-500/20' : 'bg-amber-500/5 border border-amber-500/20') : 'bg-destructive/5 border border-destructive/20'}`}>
                {!verifyResult.ok ? (
                  <div className="flex items-center gap-2 text-destructive text-sm"><XCircle className="w-4 h-4" /> {verifyResult.reason}</div>
                ) : (
                  <div className="flex gap-3">
                    {verifyResult.student?.photo_url ? (
                      <img src={verifyResult.student.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover" />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center text-[10px] text-muted-foreground">No photo</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-foreground truncate">{verifyResult.member.name}</p>
                        {verifyResult.fullyVerified && <BadgeCheck className="w-4 h-4 text-green-600 shrink-0" />}
                      </div>
                      <p className="text-[10px] font-mono text-muted-foreground">#{verifyResult.member.unique_code}</p>
                      {verifyResult.student?.father_name && <p className="text-[11px] text-muted-foreground">S/o {verifyResult.student.father_name}</p>}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${verifyResult.active ? 'bg-green-500/10 text-green-700' : 'bg-muted text-muted-foreground'}`}>{verifyResult.active ? 'Active' : 'Inactive'}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${verifyResult.hasPhoto ? 'bg-green-500/10 text-green-700' : 'bg-muted text-muted-foreground'}`}>Photo {verifyResult.hasPhoto ? '✓' : '✗'}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${verifyResult.hasAadhaar ? 'bg-green-500/10 text-green-700' : 'bg-muted text-muted-foreground'}`}>Aadhaar {verifyResult.hasAadhaar ? '✓' : '✗'}</span>
                      </div>
                      <p className={`text-[11px] mt-1.5 font-medium ${verifyResult.fullyVerified ? 'text-green-700' : 'text-amber-700'}`}>
                        {verifyResult.fullyVerified ? '✓ Verified real student' : '⚠ Unverified — missing documents'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent></Card>
        )}

        {/* Entry/Exit Toggle — clear color cue (green/red strip), no extra labels */}
        <Card className={`border-0 shadow-xs mb-4 overflow-hidden transition-colors ${isEntryMode ? 'ring-1 ring-green-500/30' : 'ring-1 ring-destructive/30'}`}>
          <div className={`h-1.5 ${isEntryMode ? 'bg-green-500' : 'bg-destructive'}`} />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isEntryMode ? 'bg-green-500/10 text-green-600' : 'bg-destructive/10 text-destructive'}`}>
                  {isEntryMode ? <LogIn className="w-5 h-5" /> : <LogOut className="w-5 h-5" />}
                </div>
                <div>
                  <p className={`font-semibold text-sm ${isEntryMode ? 'text-green-700 dark:text-green-400' : 'text-destructive'}`}>
                    {isEntryMode ? 'Entry Mode' : 'Exit Mode'}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{isEntryMode ? 'Scanning for check-in' : 'Scanning for check-out'}</p>
                </div>
              </div>
              <Switch checked={!isEntryMode} onCheckedChange={(checked) => { setIsEntryMode(!checked); setScanResult(null); }} />
            </div>
          </CardContent>
        </Card>

        {/* Master QR Code */}
        <Card className="border-0 shadow-xs mb-4 cursor-pointer" onClick={() => setShowMasterQR(!showMasterQR)}>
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

        {/* Manual Input */}
        {inputMode === 'manual' && (
          <Card className="border-0 shadow-xs mb-6"><CardContent className="p-4 space-y-3">
            <p className="text-sm text-muted-foreground">Enter member's unique code:</p>
            <div className="flex gap-2">
              <Input value={manualCode} onChange={(e) => setManualCode(e.target.value)} placeholder="e.g., a1b2c3d4" className="h-12 font-mono"
                onKeyDown={(e) => { if (e.key === 'Enter' && manualCode) processCode(manualCode); }} />
              <Button
                className={`h-12 px-6 text-white ${isEntryMode ? 'bg-green-600 hover:bg-green-600/90' : 'bg-destructive hover:bg-destructive/90'}`}
                onClick={() => { if (manualCode) processCode(manualCode); }}
                disabled={processing || !manualCode}
              >
                {isEntryMode ? 'Check In' : 'Check Out'}
              </Button>
            </div>
          </CardContent></Card>
        )}

        {/* Camera View */}
        {inputMode === 'camera' && (
          <div className="fixed inset-0 z-50 bg-black flex flex-col">
            <div className="flex items-center justify-between p-4">
              <p className="text-white font-medium">Point camera at member's QR</p>
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={() => setInputMode('manual')}>✕ Close</Button>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div id="qr-reader" ref={scannerRef} className="w-full max-w-md" />
            </div>
          </div>
        )}

        {scanResult && (
          <Card className={`border-0 shadow-xs animate-fade-in ${scanResult.success ? 'bg-green-500/5' : 'bg-destructive/5'}`}>
            <CardContent className="p-6 text-center">
              {scanResult.success ? <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" /> : <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />}
              <p className="text-lg font-semibold text-foreground">{scanResult.message}</p>
              {scanResult.detail && <p className="text-sm text-muted-foreground mt-1">{scanResult.detail}</p>}
              <Button variant="outline" className="mt-4" onClick={() => { setScanResult(null); setManualCode(''); }}>Scan Another</Button>
            </CardContent>
          </Card>
        )}
      </div>
      <CoachMark
        id="scanner_intro"
        title="Show this QR for 1-tap check-in"
        text="Tap the Library Master QR card. Display it at your entrance — students scan it to mark attendance instantly."
        position="bottom-right"
      />
    </AdminLayout>
  );
};

export default Scanner;
