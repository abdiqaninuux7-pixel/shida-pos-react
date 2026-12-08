// Simple calculator (digits, + − × ÷, decimal). Evaluated with a tiny parser, never eval().
import { useEffect, useState } from 'react';
import Modal, { ModalHeader } from '../ui/Modal';

function evaluate(expr) {
  const tokens = expr.match(/\d+\.?\d*|\.\d+|[+\-*/]/g) || [];
  let pos = 0;
  const num = () => { let sign = 1; while (tokens[pos] === '-' || tokens[pos] === '+') { if (tokens[pos] === '-') sign = -sign; pos += 1; } const v = Number(tokens[pos++]); if (!Number.isFinite(v)) throw new Error('bad'); return sign * v; };
  const term = () => { let v = num(); while (tokens[pos] === '*' || tokens[pos] === '/') { const op = tokens[pos++]; const r = num(); v = op === '*' ? v * r : v / r; } return v; };
  let v = term(); while (tokens[pos] === '+' || tokens[pos] === '-') { const op = tokens[pos++]; const r = term(); v = op === '+' ? v + r : v - r; }
  if (pos !== tokens.length || !Number.isFinite(v)) throw new Error('bad');
  return String(Number(v.toFixed(8)));
}

export default function CalculatorModal({ onClose }) {
  const [d, setD] = useState('');
  const press = (k) => setD((x) => (x === 'Error' ? '' : x) + k);
  const compute = () => setD((x) => { try { return x ? evaluate(x) : ''; } catch { return 'Error'; } });
  useEffect(() => {
    const onKey = (e) => { if (/^[0-9.+\-*/]$/.test(e.key)) press(e.key); else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); compute(); } else if (e.key === 'Backspace') setD((x) => x.slice(0, -1)); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);
  const keys = [['C', () => setD(''), 'bg-rose-500/20 text-rose-300'], ['/', () => press('/')], ['*', () => press('*')], ['⌫', () => setD((x) => x.slice(0, -1))], ['7'], ['8'], ['9'], ['-', () => press('-')], ['4'], ['5'], ['6'], ['+', () => press('+')], ['1'], ['2'], ['3'], ['=', compute, 'gold-gradient text-black row-span-2'], ['0', null, 'col-span-2'], ['.']];
  return (
    <Modal id="calculator-modal" onClose={onClose} className="bg-dark-900 border border-white/10 text-white max-w-xs w-full rounded-3xl p-5 shadow-2xl space-y-3 animate-fade">
      <ModalHeader title="Calculator" onClose={onClose} />
      <div id="calc-display" className="bg-dark-950 rounded-xl p-3 text-right text-2xl font-mono font-bold min-h-[3rem] break-all">{d || '0'}</div>
      <div className="grid grid-cols-4 gap-2">{keys.map(([k, fn, cls = 'bg-white/5 hover:bg-white/10']) => <button key={k} type="button" onClick={fn || (() => press(k))} className={`py-3 rounded-xl font-bold ${cls}`}>{k}</button>)}</div>
    </Modal>
  );
}
