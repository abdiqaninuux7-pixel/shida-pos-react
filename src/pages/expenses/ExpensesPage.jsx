// Branch operating expenses: list (paged) and add in any allowed currency. Cashiers can view but cannot add (RLS).
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must } from '../../lib/supabase';
import { CURRENCY_NAMES, allowedCurrencies, formatMoney, rateToUSD } from '../../lib/money';
import { debtPaymentMethods } from '../debts/DebtsPage';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const PAGE = 100;
const COLS = 'id,business_id,branch_id,category,description,source,amount,currency,exchange_rate_to_usd,amount_usd,payment_method,expense_date,date,created_at';
const sources = (branch) => (branch?.code === 'UK'
  ? [['Cash Account', 'Cash Account'], ['Card/Bank Account', 'Card / Bank Account'], ['Other', 'Other']]
  : [['Cash Account', 'Cash Account'], ['Merchant (Zaad/Edahab)', 'Merchant (ZAAD / EDAHAB)'], ['Other', 'Other']]);

function ExpenseModal({ onClose, onSaved }) {
  const { user, branch } = useSession();
  const toast = useToast();
  const allowed = allowedCurrencies(branch);
  const [f, setF] = useState({ desc: '', amount: '', currency: allowed.includes(branch?.base_currency) ? branch.base_currency : allowed[0], method: debtPaymentMethods(branch)[0][0], source: sources(branch)[0][0] });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  async function save(e) {
    e.preventDefault();
    const amount = Number(f.amount);
    if (!f.desc.trim() || !Number.isFinite(amount) || amount <= 0) { toast('Enter a description and a valid expense amount.', 'error'); return; }
    setBusy(true);
    try {
      must(await supabase.from('expenses').insert([{ business_id: user.business_id, branch_id: user.branch_id, category: f.source || 'General', description: f.desc.trim(), amount, currency: f.currency, payment_method: f.method, source: f.source, expense_date: new Date().toISOString().slice(0, 10), date: new Date().toLocaleDateString() }]));
      toast(`Expense saved: ${formatMoney(amount, f.currency)}.`, 'success'); playBeep('success');
      onSaved();
    } catch (err) { toast(`Failed to save expense: ${err.message || 'Unknown error'}`, 'error'); playBeep('error'); }
    finally { setBusy(false); }
  }
  const cls = 'w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white';
  return (
    <Modal id="expense-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
      <ModalHeader title="Add Expense" subtitle={branch?.name} onClose={busy ? undefined : onClose} />
      <form onSubmit={save} className="space-y-3 text-xs">
        <label className="block text-slate-400">Description<input id="exp-desc" value={f.desc} onChange={set('desc')} className={`${cls} mt-1`} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-slate-400"><span id="exp-amount-label">Amount ({f.currency})</span><input id="exp-amount" type="number" step="any" min="0" value={f.amount} onChange={set('amount')} className={`${cls} mt-1 font-mono`} /></label>
          <label className="block text-slate-400">Currency<select id="exp-currency" value={f.currency} onChange={set('currency')} className={`${cls} mt-1`}>{allowed.map((c) => <option key={c} value={c}>{c} ({CURRENCY_NAMES[c] || c})</option>)}</select></label>
          <label className="block text-slate-400 font-bold">Payment method<select id="exp-method" value={f.method} onChange={set('method')} className={`${cls} mt-1`}>{debtPaymentMethods(branch).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          <label className="block text-slate-400 font-bold">Paid from<select id="exp-source" value={f.source} onChange={set('source')} className={`${cls} mt-1`}>{sources(branch).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="flex-1 bg-white/5 py-2.5 rounded-xl font-bold">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 gold-gradient text-black py-2.5 rounded-xl font-extrabold">{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Save Expense'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function ExpensesPage() {
  const { user, branch, canManage } = useSession();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const base = branch?.base_currency || 'USD'; const baseRate = rateToUSD(branch, base);

  const load = useCallback(async (offset = 0) => {
    setLoading(true);
    try {
      const page = must(await supabase.from('expenses').select(COLS).eq('business_id', user.business_id).eq('branch_id', user.branch_id).order('expense_date', { ascending: false }).range(offset, offset + PAGE - 1)) || [];
      const mapped = page.map((x) => ({ id: x.id, desc: x.description || x.category || 'Expense', source: x.source || x.payment_method || 'Expense', method: x.payment_method, amount: Number(x.amount || 0), currency: x.currency || 'USD', amountUsd: Number(x.amount_usd ?? Number(x.amount || 0) * Number(x.exchange_rate_to_usd || 1)), date: x.expense_date || x.date || x.created_at }));
      setRows((r) => (offset ? [...r, ...mapped] : mapped)); setHasMore(page.length === PAGE);
    } catch (e) { toast(`Expenses could not be loaded: ${e.message}`, 'error'); }
    finally { setLoading(false); }
  }, [user.business_id, user.branch_id, toast]);
  useEffect(() => { load(); }, [load]);
  const totalUsd = rows.reduce((s, r) => s + r.amountUsd, 0);

  return (
    <section id="tab-expenses" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-money-bill-transfer text-gold-500"></i> Expenses <span className="text-[10px] text-slate-400 font-normal">Loaded total: {formatMoney(totalUsd / baseRate, base)}</span></h2>
        {canManage && <button onClick={() => setAdding(true)} className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-xs"><i className="fa-solid fa-plus mr-1"></i> Add Expense</button>}
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5"><tr><th className="p-3">Description</th><th className="p-3">Source</th><th className="p-3 text-right">Amount</th><th className="p-3">Date</th></tr></thead>
            <tbody id="expenses-table-body" className="divide-y divide-white/5 text-slate-300">
              {loading && !rows.length && <tr><td colSpan="4" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading…</td></tr>}
              {!loading && !rows.length && <tr><td colSpan="4" className="p-4 text-center text-slate-500">No expenses recorded for this branch.</td></tr>}
              {rows.map((e) => (
                <tr key={e.id} className="border-b border-white/5">
                  <td className="p-3">{e.desc}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${e.source === 'Merchant (Zaad/Edahab)' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}`}>{e.source}</span>{e.method && <span className="ml-1 text-[10px] text-slate-500 uppercase">{e.method}</span>}</td>
                  <td className="p-3 text-right text-rose-400 font-bold">{formatMoney(e.amount, e.currency)}{e.currency !== 'USD' && <small className="block text-slate-500">≈ {formatMoney(e.amountUsd, 'USD')}</small>}</td>
                  <td className="p-3">{String(e.date || '').slice(0, 10)}</td>
                </tr>
              ))}
              {hasMore && <tr><td colSpan="4" className="p-3 text-center"><button disabled={loading} onClick={() => load(rows.length)} className="px-4 py-2 rounded-lg bg-white/10 text-sm">Load 100 more</button></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {adding && <ExpenseModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
    </section>
  );
}
