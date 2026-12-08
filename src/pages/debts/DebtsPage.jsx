// Open debts for the branch: list (100 per page), pay in any allowed currency, payment history.
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { CURRENCY_NAMES, allowedCurrencies, formatMoney, rateToUSD } from '../../lib/money';
import Modal, { ModalHeader } from '../../components/ui/Modal';
import { WhatsAppButton, debtMessage, useWhatsApp } from '../../lib/whatsapp';

const PAGE = 100;
const COLS = 'id,business_id,branch_id,sale_id,customer_name,phone,currency,exchange_rate_to_usd,original_amount,original_amount_usd,paid_amount,paid_amount_usd,total,status,date,created_at';
const mapDebt = (d) => ({ id: String(d.id), saleId: d.sale_id, customerName: d.customer_name || 'Customer', phone: d.phone || '-', currency: d.currency || 'USD', exchangeRateToUsd: Number(d.exchange_rate_to_usd || 1), total: Number(d.total || 0), originalTotal: Number(d.original_amount || d.total || 0), paidTotal: Number(d.paid_amount || 0), status: d.status || 'open', date: d.date || d.created_at });

export const debtPaymentMethods = (branch) => (branch?.code === 'UK'
  ? [['cash', 'Cash'], ['card', 'Card'], ['bank', 'Bank Transfer'], ['other', 'Other']]
  : [['cash', 'Cash'], ['zaad', 'ZAAD'], ['edahab', 'EDAHAB'], ['bank', 'Bank Transfer'], ['other', 'Other']]);

function PayDebtModal({ debt, onClose, onPaid }) {
  const { user, branch } = useSession();
  const toast = useToast();
  const allowed = allowedCurrencies(branch);
  const primary = branch?.base_currency || allowed[0];
  const [currency, setCurrency] = useState(allowed.includes(primary) ? primary : allowed.includes(debt.currency) ? debt.currency : allowed[0]);
  const remainingUsd = debt.total * debt.exchangeRateToUsd;
  const full = (c) => (remainingUsd / rateToUSD(branch, c)).toFixed(c === 'SLSH' ? 0 : 2);
  const [amount, setAmount] = useState(() => full(currency));
  const [method, setMethod] = useState(debtPaymentMethods(branch)[0][0]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setErr('');
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0) { setErr('Enter a valid payment amount.'); return; }
    if (a * rateToUSD(branch, currency) > remainingUsd + 0.02) { setErr('Payment cannot exceed the remaining balance.'); return; }
    setBusy(true);
    try {
      await rpc('process_debt_payment_for_branch', { p_debt_id: debt.id, p_amount: a, p_currency: currency, p_method: method, p_note: 'Debt payment', p_branch_id: user.branch_id });
      toast(`Debt payment saved: ${formatMoney(a, currency)}.`, 'success'); playBeep('success');
      onPaid();
    } catch (ex) { setErr(ex.message || 'Payment failed.'); playBeep('error'); }
    finally { setBusy(false); }
  }

  return (
    <Modal id="pay-debt-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
      <ModalHeader title="Pay Debt" subtitle={debt.customerName} onClose={busy ? undefined : onClose} />
      <form onSubmit={submit} className="space-y-3 text-xs">
        <div className="bg-dark-950 rounded-2xl p-3 border border-white/5 space-y-1">
          <div className="flex justify-between"><span className="text-slate-400">Debt #</span><span id="pay-debt-receipt" className="font-mono">{debt.id.slice(0, 8)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Balance</span><b id="pay-current-balance" className="text-rose-400 font-mono">{formatMoney(debt.total, debt.currency)}</b></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-slate-400">Currency<select id="pay-debt-currency" value={currency} onChange={(e) => { setCurrency(e.target.value); setAmount(full(e.target.value)); }} className="mt-1 w-full bg-dark-950 border border-white/10 rounded-xl px-2 py-2 text-white">{allowed.map((c) => <option key={c} value={c}>{c} ({CURRENCY_NAMES[c] || c})</option>)}</select></label>
          <label className="text-slate-400">Method<select id="pay-debt-method" value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full bg-dark-950 border border-white/10 rounded-xl px-2 py-2 text-white">{debtPaymentMethods(branch).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        </div>
        <label className="block text-slate-400"><span id="pay-amount-label">Payment Amount ({currency})</span><input id="pay-amount-input" type="number" step="any" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full bg-dark-950 border border-gold-500/30 rounded-xl px-3 py-2.5 text-white font-mono text-sm" /></label>
        {err && <p id="pay-debt-error" className="text-rose-400 font-bold">{err}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="flex-1 bg-white/5 py-2.5 rounded-xl font-bold">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 gold-gradient text-black py-2.5 rounded-xl font-extrabold">{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Save Payment'}</button>
        </div>
      </form>
    </Modal>
  );
}

function DebtHistoryModal({ debt, onClose }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    supabase.from('debt_payments').select('amount,currency,payment_method,method,note,paid_at,amount_usd,exchange_rate_to_usd').eq('debt_id', debt.id).order('paid_at', { ascending: false })
      .then(({ data, error }) => (error ? setErr(error.message) : setRows(data || [])));
  }, [debt.id]);
  return (
    <Modal id="debt-history-modal" onClose={onClose}>
      <ModalHeader title="Debt Payment History" subtitle={`${debt.customerName} · ${debt.id.slice(0, 8)}`} onClose={onClose} />
      <div className="grid grid-cols-3 gap-2 text-xs">
        {[['Original', debt.originalTotal, 'text-white'], ['Paid', debt.paidTotal, 'text-emerald-400'], ['Remaining', debt.total, 'text-rose-400']].map(([l, v, c]) => <div key={l} className="bg-dark-950 rounded-xl p-2.5 border border-white/5"><div className="text-[10px] text-slate-400">{l}</div><div className={`font-bold font-mono ${c}`}>{formatMoney(v, debt.currency)}</div></div>)}
      </div>
      <table className="w-full text-xs">
        <thead className="text-slate-400 uppercase border-b border-white/5"><tr><th className="p-2 text-left">Date</th><th className="p-2 text-right">Amount</th><th className="p-2 text-left">Method</th><th className="p-2 text-left">Note</th></tr></thead>
        <tbody id="debt-history-tbody">
          {err && <tr><td colSpan="4" className="p-3 text-center text-rose-400">{err}</td></tr>}
          {!rows && !err && <tr><td colSpan="4" className="p-3 text-center text-slate-400">Loading payment history...</td></tr>}
          {rows && !rows.length && <tr><td colSpan="4" className="p-3 text-center text-slate-500">No payment history.</td></tr>}
          {rows?.map((x, i) => (
            <tr key={i} className="border-b border-white/5"><td className="p-2">{new Date(x.paid_at).toLocaleString()}</td><td className="p-2 text-right font-bold">{formatMoney(x.amount, x.currency || debt.currency)}<small className="block text-slate-500">{formatMoney(x.amount_usd ?? Number(x.amount || 0) * Number(x.exchange_rate_to_usd || 1), 'USD')} eq.</small></td><td className="p-2">{x.payment_method || x.method || '-'}</td><td className="p-2">{x.note || ''}</td></tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

export default function DebtsPage() {
  const { user } = useSession();
  const toast = useToast();
  const [debts, setDebts] = useState([]);
  const [items, setItems] = useState({});
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [pay, setPay] = useState(null);
  const [hist, setHist] = useState(null);
  const wa = useWhatsApp();

  const load = useCallback(async (append = false, offset = 0) => {
    setLoading(true);
    try {
      const rows = must(await supabase.from('debts').select(COLS).eq('business_id', user.business_id).eq('branch_id', user.branch_id).gt('total', 0).order('created_at', { ascending: false }).range(offset, offset + PAGE - 1)) || [];
      const mapped = rows.map(mapDebt);
      setDebts((d) => (append ? [...d, ...mapped] : mapped)); setHasMore(rows.length === PAGE);
      const saleIds = mapped.map((d) => d.saleId).filter(Boolean);
      for (let i = 0; i < saleIds.length; i += 100) {
        const its = must(await supabase.from('sale_items').select('sale_id,name,product_name,qty,quantity,variant_name').in('sale_id', saleIds.slice(i, i + 100))) || [];
        const map = {};
        its.forEach((x) => (map[x.sale_id] ||= []).push(`${x.name || x.product_name || 'Item'}${x.variant_name ? ` · ${x.variant_name}` : ''} (x${Number(x.qty ?? x.quantity ?? 1)})`));
        setItems((s) => ({ ...s, ...map }));
      }
    } catch (e) { toast(`Debts could not be loaded: ${e.message}`, 'error'); }
    finally { setLoading(false); }
  }, [user.business_id, user.branch_id, toast]);
  useEffect(() => { load(); }, [load]);

  const q = query.trim().toLowerCase();
  const list = debts.filter((d) => !q || d.customerName.toLowerCase().includes(q) || d.phone.toLowerCase().includes(q));

  return (
    <section id="tab-debts" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-hand-holding-dollar text-gold-500"></i> Customer Debts</h2>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer / phone" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs w-56" />
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5"><tr><th className="p-3">Debt #</th><th className="p-3">Customer</th><th className="p-3">Phone</th><th className="p-3">Items</th><th className="p-3 text-right">Balance</th><th className="p-3 text-center">Date</th><th className="p-3 text-center">Action</th></tr></thead>
            <tbody id="debts-table-body" className="divide-y divide-white/5 text-slate-300">
              {loading && !debts.length && <tr><td colSpan="7" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading…</td></tr>}
              {!loading && !list.length && <tr><td colSpan="7" className="p-4 text-center text-slate-500">No open debts for this branch.</td></tr>}
              {list.map((d) => (
                <tr key={d.id} className="border-b border-white/5">
                  <td className="p-3 font-mono" title={d.id}>{d.id.slice(0, 8)}</td>
                  <td className="p-3">{d.customerName}</td>
                  <td className="p-3">{d.phone}</td>
                  <td className="p-3 text-slate-300">{(items[d.saleId] || []).join(', ') || 'Purchased items'}</td>
                  <td className="p-3 text-right font-bold text-rose-400 font-mono">{formatMoney(d.total, d.currency)}<small className="block text-slate-500">{d.status === 'partial' ? 'PARTIAL' : d.status === 'paid' ? 'PAID' : 'UNPAID'} · Original {formatMoney(d.originalTotal, d.currency)}</small></td>
                  <td className="p-3 text-center">{d.date ? String(d.date).replace('T', ' ').slice(0, 19) : ''}</td>
                  <td className="p-3 text-center space-x-1.5 whitespace-nowrap">
                    <button onClick={() => setPay(d)} className="px-2.5 py-1 bg-gold-500 text-black font-extrabold rounded-lg cursor-pointer">Pay</button>
                    <button onClick={() => setHist(d)} className="px-2.5 py-1 bg-blue-500/20 text-blue-400 font-bold rounded-lg cursor-pointer">History</button>
                    <WhatsAppButton title="Send debt reminder" onClick={() => wa.share(d.phone, debtMessage(d, wa.branchName), 'Debt reminder')} />
                  </td>
                </tr>
              ))}
              {hasMore && <tr><td colSpan="7" className="p-3 text-center"><button type="button" disabled={loading} onClick={() => load(true, debts.length)} className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">Load 100 more debts</button></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {pay && <PayDebtModal debt={pay} onClose={() => setPay(null)} onPaid={() => { setPay(null); load(); }} />}
      {hist && <DebtHistoryModal debt={hist} onClose={() => setHist(null)} />}
    </section>
  );
}
