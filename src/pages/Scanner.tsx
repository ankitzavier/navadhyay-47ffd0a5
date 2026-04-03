import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BottomNav from '@/components/BottomNav';
import { ScanLine, LogIn, LogOut, CheckCircle2, XCircle, Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

const Scanner = () => {
  const { data: library } = useLibrary();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const mode = searchParams.get('mode') || 'entry';
  const [scanResult, setScanResult] = useState<any>(null);
  const [manualCode, setManualCode] = useState('');
  const [useManual, setUseManual] = useState(true);
  const [processing, setProcessing] = useState(false);
  const scannerRef = useRef<HTMLDivElement>(null);

  const processCode = async (code: string) => {
    if (!library || processing) return;
    setProcessing(true);

    try {
      // Find member by unique code
      const { data: member, error: memberErr } = await supabase
        .from('members')
        .select('*')
        .eq('unique_code', code)
        .eq('library_id', library.id)
        .maybeSingle();

      if (memberErr || !member) {
        setScanResult({ success: false, message: 'Member not found' });
        setProcessing(false);
        return;
      }

      if (mode === 'entry') {
        // Check if already checked in
        const { data: existing } = await supabase
          .from('attendance_logs')
          .select('id')
          .eq('member_id', member.id)
          .is('exit_time', null)
          .maybeSingle();

        if (existing) {
          setScanResult({ success: false, message: `${member.name} is already checked in` });
          setProcessing(false);
          return;
        }

        // Find available seat
        const { data: seat } = await supabase
          .from('seats')
          .select('*')
          .eq('library_id', library.id)
          .eq('is_occupied', false)
          .limit(1)
          .maybeSingle();

        // Create attendance log
        await supabase.from('attendance_logs').insert({
          member_id: member.id,
          library_id: library.id,
          seat_number: seat?.seat_number ?? null,
        });

        // Mark seat as occupied
        if (seat) {
          await supabase
            .from('seats')
            .update({ is_occupied: true, current_member_id: member.id })
            .eq('id', seat.id);
        }

        setScanResult({
          success: true,
          message: `${member.name} checked in`,
          detail: seat ? `Seat #${seat.seat_number}` : 'No seat assigned',
        });
      } else {
        // Exit: find active attendance
        const { data: log } = await supabase
          .from('attendance_logs')
          .select('*')
          .eq('member_id', member.id)
          .is('exit_time', null)
          .maybeSingle();

        if (!log) {
          setScanResult({ success: false, message: `${member.name} is not checked in` });
          setProcessing(false);
          return;
        }

        const now = new Date();
        const entry = new Date(log.entry_time);
        const durationMinutes = Math.round((now.getTime() - entry.getTime()) / 60000);

        // Update attendance log
        await supabase
          .from('attendance_logs')
          .update({ exit_time: now.toISOString(), duration_minutes: durationMinutes })
          .eq('id', log.id);

        // Free seat
        if (log.seat_number) {
          await supabase
            .from('seats')
            .update({ is_occupied: false, current_member_id: null })
            .eq('library_id', library.id)
            .eq('seat_number', log.seat_number);
        }

        // Calculate billing if hourly
        if (library.pricing_model !== 'monthly' && library.hourly_rate) {
          const hours = Math.ceil(durationMinutes / 60);
          const amount = hours * Number(library.hourly_rate);
          await supabase.from('billing_records').insert({
            member_id: member.id,
            library_id: library.id,
            amount,
            billing_type: 'hourly',
            description: `${hours}h session`,
          });
        }

        setScanResult({
          success: true,
          message: `${member.name} checked out`,
          detail: `Duration: ${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`,
        });
      }

      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['seats'] });
    } catch (err: any) {
      setScanResult({ success: false, message: err.message });
    } finally {
      setProcessing(false);
    }
  };

  // Camera scanner
  useEffect(() => {
    if (useManual || !scannerRef.current) return;

    let html5QrCode: any;

    const initScanner = async () => {
      const { Html5Qrcode } = await import('html5-qrcode');
      html5QrCode = new Html5Qrcode('qr-reader');
      try {
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (text: string) => {
            html5QrCode.stop();
            processCode(text);
          },
          () => {}
        );
      } catch (err) {
        toast.error('Camera access denied. Use manual entry.');
        setUseManual(true);
      }
    };

    initScanner();

    return () => {
      html5QrCode?.stop?.().catch(() => {});
    };
  }, [useManual, library]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-foreground">
            {mode === 'entry' ? 'Scan Entry' : 'Scan Exit'}
          </h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setUseManual(!useManual)}
            className="gap-1"
          >
            {useManual ? <ScanLine className="w-4 h-4" /> : <Keyboard className="w-4 h-4" />}
            {useManual ? 'Camera' : 'Manual'}
          </Button>
        </div>

        {/* Mode Toggle */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={mode === 'entry' ? 'default' : 'outline'}
            className="flex-1 gap-2"
            onClick={() => {
              const sp = new URLSearchParams(searchParams);
              sp.set('mode', 'entry');
              window.history.replaceState(null, '', `?${sp}`);
              setScanResult(null);
            }}
          >
            <LogIn className="w-4 h-4" /> Entry
          </Button>
          <Button
            variant={mode === 'exit' ? 'default' : 'outline'}
            className="flex-1 gap-2"
            onClick={() => {
              const sp = new URLSearchParams(searchParams);
              sp.set('mode', 'exit');
              window.history.replaceState(null, '', `?${sp}`);
              setScanResult(null);
            }}
          >
            <LogOut className="w-4 h-4" /> Exit
          </Button>
        </div>

        {/* Scanner Area */}
        {useManual ? (
          <Card className="border-0 shadow-sm mb-6">
            <CardContent className="p-4 space-y-3">
              <p className="text-sm text-muted-foreground">Enter member's unique code:</p>
              <div className="flex gap-2">
                <Input
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="e.g., a1b2c3d4"
                  className="h-12 font-mono"
                />
                <Button
                  className="h-12 px-6"
                  onClick={() => {
                    if (manualCode) processCode(manualCode);
                  }}
                  disabled={processing || !manualCode}
                >
                  Go
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-0 shadow-sm mb-6 overflow-hidden">
            <CardContent className="p-0">
              <div id="qr-reader" ref={scannerRef} className="w-full" />
            </CardContent>
          </Card>
        )}

        {/* Result */}
        {scanResult && (
          <Card className={`border-0 shadow-sm animate-fade-in ${
            scanResult.success ? 'bg-success/5' : 'bg-destructive/5'
          }`}>
            <CardContent className="p-6 text-center">
              {scanResult.success ? (
                <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
              ) : (
                <XCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
              )}
              <p className="text-lg font-semibold text-foreground">{scanResult.message}</p>
              {scanResult.detail && (
                <p className="text-sm text-muted-foreground mt-1">{scanResult.detail}</p>
              )}
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setScanResult(null);
                  setManualCode('');
                }}
              >
                Scan Another
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Scanner;
