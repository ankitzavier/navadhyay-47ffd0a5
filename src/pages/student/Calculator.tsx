import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { ArrowLeft, Delete } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { triggerHaptic } from '@/hooks/usePullToRefresh';

// Safe expression evaluator — only digits, operators, parens, decimal, percent.
const safeEval = (expr: string): string => {
  if (!expr) return '0';
  // Replace display operators
  const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!/^[\d+\-*/.()% ]+$/.test(sanitized)) return 'Error';
  // Convert trailing/standalone % to /100
  const withPct = sanitized.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${withPct})`)();
    if (typeof result !== 'number' || !isFinite(result)) return 'Error';
    return String(Math.round(result * 1e10) / 1e10);
  } catch {
    return 'Error';
  }
};

const buttons: Array<{ label: string; type?: 'op' | 'eq' | 'fn' | 'clear'; span?: number }> = [
  { label: 'C', type: 'clear' }, { label: '(' }, { label: ')' }, { label: '÷', type: 'op' },
  { label: '7' }, { label: '8' }, { label: '9' }, { label: '×', type: 'op' },
  { label: '4' }, { label: '5' }, { label: '6' }, { label: '−', type: 'op' },
  { label: '1' }, { label: '2' }, { label: '3' }, { label: '+', type: 'op' },
  { label: '%', type: 'fn' }, { label: '0' }, { label: '.' }, { label: '=', type: 'eq' },
];

const Calculator = () => {
  const navigate = useNavigate();
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');

  useEffect(() => {
    setResult(expr ? safeEval(expr) : '0');
  }, [expr]);

  const press = useCallback((label: string, type?: string) => {
    triggerHaptic(10);
    if (type === 'clear') { setExpr(''); return; }
    if (type === 'eq') {
      const r = safeEval(expr);
      if (r !== 'Error') setExpr(r);
      return;
    }
    setExpr((e) => e + label);
  }, [expr]);

  const backspace = () => { triggerHaptic(10); setExpr((e) => e.slice(0, -1)); };

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (/^[\d.()%]$/.test(k)) setExpr((p) => p + k);
      else if (k === '+' || k === '-') setExpr((p) => p + (k === '-' ? '−' : '+'));
      else if (k === '*') setExpr((p) => p + '×');
      else if (k === '/') { e.preventDefault(); setExpr((p) => p + '÷'); }
      else if (k === 'Enter' || k === '=') { const r = safeEval(expr); if (r !== 'Error') setExpr(r); }
      else if (k === 'Backspace') setExpr((p) => p.slice(0, -1));
      else if (k === 'Escape') setExpr('');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expr]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 flex flex-col">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Calculator</h1>
            <p className="text-xs text-muted-foreground">Quick math · keyboard supported</p>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col">
        {/* Display */}
        <Card className="border-0 shadow-md mb-4 bg-card overflow-hidden">
          <div className="p-5 min-h-[140px] flex flex-col justify-end">
            <p className="text-right text-sm text-muted-foreground font-mono break-all min-h-[20px]">{expr || '\u00A0'}</p>
            <motion.p
              key={result}
              initial={{ opacity: 0.5, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`text-right text-5xl font-bold tabular-nums break-all ${result === 'Error' ? 'text-destructive' : 'text-foreground'}`}
            >
              {result}
            </motion.p>
          </div>
        </Card>

        {/* Backspace */}
        <div className="flex justify-end mb-2">
          <Button variant="ghost" size="sm" onClick={backspace} aria-label="Backspace">
            <Delete className="w-4 h-4 mr-1" /> Back
          </Button>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-2 flex-1">
          {buttons.map((b) => {
            const isOp = b.type === 'op';
            const isEq = b.type === 'eq';
            const isClear = b.type === 'clear';
            const isFn = b.type === 'fn';
            return (
              <button
                key={b.label}
                onClick={() => press(b.label, b.type)}
                className={`rounded-2xl h-16 text-2xl font-semibold transition-all active:scale-95 shadow-sm
                  ${isClear ? 'bg-destructive/10 text-destructive hover:bg-destructive/20' : ''}
                  ${isOp ? 'bg-accent/15 text-accent hover:bg-accent/25' : ''}
                  ${isEq ? 'bg-accent text-accent-foreground hover:opacity-90' : ''}
                  ${isFn ? 'bg-muted text-foreground hover:bg-muted/70' : ''}
                  ${!isClear && !isOp && !isEq && !isFn ? 'bg-card border border-border text-foreground hover:bg-muted/50' : ''}
                `}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Calculator;
