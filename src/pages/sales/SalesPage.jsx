// Sales history: latest 100, date search with paging, receipt-number search, view/reprint, partial returns (48h window).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { formatMoney, rateToUSD } from '../../lib/money';
import { printSection } from '../../lib/print';
import { SALE_COLS, hydrateSales, returnedTotal } from '../../lib/salesData';
import { ReceiptModal } from '../pos/PosModals';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const PAGE = 100;
const LOCK_MS = 48 * 60 * 60 * 1000;

function ReturnModal({ sale, returns, onClose, onDone }) {
  const toast = useToast();
  const [qty, setQty] = useState({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const c = sale.currency;
  const already = (item) => returns.filter((r) => String(r.saleId) === String(sale.id)).flatMap((r) => r.items)
    .filter((ri) => String(ri.id) === String(item.id) && String(ri.variantId || '') === String(item.variantId || '')).reduce((n, ri) => n + ri.qty, 0);
  const selected = sale.items.map((i, idx) => ({ i, q: Math.floor(Number(qty[idx]) || 0) })).filter((x) => x.q > 0);
  const total = Math.min(selected.reduce((s, x) => s + x.q * x.i.price, 0), Math.max(0, sale.total - returnedTotal(returns, sale.id)));

  async function submit(e) {
    e.preventDefault();
    if (!reason.trim()) { toast('Please enter return reason.', 'error'); playBeep('error'); return; }
    if (Date.now() - sale.createdAt > LOCK_MS) { toast('Return locked: this sale is older than 48 hours.', 'error'); return; }
    if (!selected.length) { toast('Choose at least one item quantity to return.', 'error'); return; }
    setBusy(true);
    try {
      await rpc('process_sale_return', { p_sale_id: sale.id, p_reason: reason.trim(), p_total: total, p_items: selected.map(({ i, q }) => ({ id: i.id, qty: q, price: i.price, name: i.name, variant_id: i.variantId || null, variant_name: i.variantName || null })) });
      toast('Sale return processed successfully & stock updated!', 'success'); playBeep('success');
      onDone();
    } catch (err) { toast(`Return Failed: ${err.message}`, 'error'); playBeep('error'); }
    finally { setBusy(false); }
  }

  return (
    <Modal id="return-modal" onClose={busy ? undefined : onClose}>
      <ModalHeader title="Sale Return" subtitle={`Receipt: ${sale.invoiceNumber} | Total: ${formatMoney(sale.total, c)}`} onClose={busy ? undefined : onClose} />
      <form onSubmit={submit} className="space-y-3 text-xs">
        <div id="return-items-summary" className="bg-dark-950 rounded-2xl p-3 border border-white/5">
          <div className="font-bold text-slate-300 mb-2">Choose only the items / quantities being returned:</div>
          {sale.items.map((item, idx) => {
            const done = already(item); const remaining = Math.max(0, item.qty - done);
            return (
              <div key={idx} className="grid grid-cols-[1fr_76px_auto] gap-2 items-center py-1 border-b border-white/5">
                <span className="text-slate-300">{item.name}{item.variantName ? ` · ${item.variantName}` : ''}<small className="block text-slate-500">Sold {item.qty} · Returned {done} · Available {remaining}</small></span>
                <input type="number" min="0" max={remaining} step="1" disabled={remaining <= 0} value={qty[idx] ?? '0'} onChange={(e) => setQty((s) => ({ ...s, [idx]: Math.min(remaining, Math.max(0, Number(e.target.value) || 0)) }))} className="return-qty-input w-full bg-dark-900 border border-white/10 rounded-lg p-2 text-center" />
                <span className="font-mono text-gold-400">{formatMoney(item.price, c)}/ea</span>
              </div>
            );
          })}
        </div>
        <textarea id="return-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows="2" placeholder="Return reason" className="w-full bg-dark-950 border border-white/10 rounded-xl p-3" />
        <div className="flex justify-between font-bold"><span>Refund total:</span><span className="text-rose-300 font-mono">{formatMoney(total, c)}</span></div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="flex-1 bg-white/5 py-2.5 rounded-xl font-bold">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 bg-rose-600 hover:bg-rose-700 py-2.5 rounded-xl font-bold">{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Process Return'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function SalesPage() {
  const { user, branch } = useSession();
  const toast = useToast();
  const [sales, setSales] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState({ kind: 'latest' }); // latest | date {from,to,offset,hasMore} | receipt
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [term, setTerm] = useState('');
  const [note, setNote] = useState('');
  const [view, setView] = useState(null);
  const [ret, setRet] = useState(null);
  const base = branch?.base_currency || 'USD';
  const baseRate = rateToUSD(branch, base);

  const run = useCallback(async (query, append = false) => {
    setLoading(true);
    try {
      const rows = must(await query) || [];
      const h = await hydrateSales(rows);
      setSales((s) => (append ? [...s, ...h.sales] : h.sales));
      setReturns((r) => (append ? [...r, ...h.returns] : h.returns));
      return rows.length;
    } catch (e) { toast(`Sales could not be loaded: ${e.message}`, 'error'); return 0; }
    finally { setLoading(false); }
  }, [toast]);

  const base_q = useCallback(() => supabase.from('sales').select(SALE_COLS).eq('business_id', user.business_id).eq('branch_id', user.branch_id).order('created_at', { ascending: false }), [user.business_id, user.branch_id]);

  const loadLatest = useCallback(async () => {
    setMode({ kind: 'latest' }); setNote('');
    const n = await run(base_q().limit(PAGE));
    setNote(`Latest ${n} sales. Use the date search to load older records.`);
  }, [run, base_q]);
  useEffect(() => { loadLatest(); }, [loadLatest]);

  function dateQuery(f, t, offset) {
    let q = base_q().range(offset, offset + PAGE - 1);
    if (f) q = q.gte('created_at', new Date(`${f}T00:00:00`).toISOString());
    if (t) { const d = new Date(`${t}T00:00:00`); d.setDate(d.getDate() + 1); q = q.lt('created_at', d.toISOString()); }
    return q;
  }
  async function searchDates() {
    if (!from && !to) { toast('Choose a From date or To date to search older sales.', 'warning'); return; }
    if (from && to && from > to) { toast('From date cannot be after To date.', 'error'); return; }
    const n = await run(dateQuery(from, to, 0));
    setMode({ kind: 'date', from, to, offset: n, hasMore: n === PAGE });
    setNote(`${n} sales loaded for the selected dates. Older records load in groups of ${PAGE}.`);
  }
  async function loadMore() {
    const n = await run(dateQuery(mode.from, mode.to, mode.offset), true);
    setMode((m) => ({ ...m, offset: m.offset + n, hasMore: n === PAGE }));
  }
  async function searchReceipt() {
    const t = term.trim();
    if (!t) { toast('Enter a Receipt ID to search.', 'warning'); return; }
    let q = supabase.from('sales').select(SALE_COLS).eq('business_id', user.business_id);
    const cashier = String(user.role).toLowerCase() === 'cashier';
    if (cashier) q = q.eq('branch_id', user.branch_id);
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(t);
    q = isUuid ? q.eq('id', t) : q.ilike('invoice_number', `${t.replace(/[\\%_]/g, '\\$&')}%`);
    const n = await run(q.order('created_at', { ascending: false }).limit(100));
    setMode({ kind: 'receipt' });
    setNote(cashier ? `Receipt search is limited to your assigned branch. ${n} result(s).` : `Receipt search covers all branches. ${n} result(s).`);
    if (!n) toast('No receipt found. Check the ID or your branch access.', 'warning');
  }
  function reset() { setFrom(''); setTo(''); setTerm(''); loadLatest(); }

  const stats = useMemo(() => {
    let items = 0; let retItems = 0; let netUsd = 0;
    sales.forEach((s) => {
      items += s.items.reduce((n, i) => n + i.qty, 0);
      const rr = returns.filter((r) => String(r.saleId) === String(s.id));
      retItems += rr.reduce((n, r) => n + r.items.reduce((x, i) => x + i.qty, 0), 0);
      if (s.method !== 'Quotation') netUsd += Math.max(0, s.totalUsd - rr.reduce((n, r) => n + r.total, 0) * s.exchangeRateToUsd);
    });
    return { count: sales.length, items, retItems, netUsd };
  }, [sales, returns]);

  return (
    <section id="tab-sales" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-receipt text-gold-500"></i> Sales History</h2>
        <div className="flex flex-wrap items-end gap-2 text-xs">
          <div className="flex gap-1"><input id="sales-receipt-search" value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && searchReceipt()} placeholder="Receipt ID / Invoice #" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-2 w-40" /><button onClick={searchReceipt} className="bg-blue-600 hover:bg-blue-700 font-bold px-3 rounded-xl"><i className="fa-solid fa-magnifying-glass"></i></button></div>
          <label className="text-slate-400">From<input id="sales-filter-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="block bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-white" /></label>
          <label className="text-slate-400">To<input id="sales-filter-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="block bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-white" /></label>
          <button onClick={searchDates} className="gold-gradient text-black font-bold px-3 py-2 rounded-xl">Search</button>
          <button onClick={reset} className="bg-white/5 font-bold px-3 py-2 rounded-xl">Reset</button>
          <button onClick={() => printSection('sales-table-card-container')} className="bg-white/5 font-bold px-3 py-2 rounded-xl"><i className="fa-solid fa-print"></i> Print</button>
        </div>
      </div>
      {note && <p id="sales-cache-note" className="text-[10px] text-slate-500 px-1">{note}</p>}
      <div id="shida-sales-overview" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[['Sales', stats.count], ['Items sold', stats.items], ['Items returned', stats.retItems], [`Net (${base})`, formatMoney(stats.netUsd / baseRate, base)]].map(([l, v]) => (
          <div key={l} className="bg-dark-900 border border-white/5 rounded-2xl p-3"><div className="text-[10px] text-slate-400">{l}</div><div className="text-sm font-black text-gold-300 mt-1">{v}</div></div>
        ))}
      </div>
      <div id="sales-table-card-container" className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
              <tr><th className="p-3">Receipt #</th><th className="p-3">Date</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Method</th><th className="p-3 text-right">Total</th><th className="p-3 text-center">Status</th><th className="p-3 text-center">Action</th></tr>
            </thead>
            <tbody id="sales-table-body" className="divide-y divide-white/5 text-slate-300">
              {loading && !sales.length && <tr><td colSpan="8" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading sales…</td></tr>}
              {!loading && !sales.length && <tr><td colSpan="8" className="p-4 text-center text-slate-500">No sales found for selected dates.</td></tr>}
              {sales.map((s) => {
                const rr = returns.filter((r) => String(r.saleId) === String(s.id));
                const retAmt = rr.reduce((n, r) => n + r.total, 0); const net = Math.max(0, s.total - retAmt);
                const sold = s.items.reduce((n, i) => n + i.qty, 0); const returned = rr.reduce((n, r) => n + r.items.reduce((x, i) => x + i.qty, 0), 0);
                const locked = Date.now() - s.createdAt > LOCK_MS;
                return (
                  <tr key={s.id} className="border-b border-white/5">
                    <td className="p-3 font-mono">{s.invoiceNumber}</td>
                    <td className="p-3">{s.date}</td>
                    <td className="p-3">{s.customerName}</td>
                    <td className="p-3">{s.items.map((i) => i.name + (i.variantName ? ` · ${i.variantName}` : '')).join(', ')}</td>
                    <td className="p-3">{s.method}</td>
                    <td className="p-3 text-right font-bold text-gold-400">{formatMoney(net, s.currency)}{retAmt > 0 && <small className="block text-rose-400">RETURN -{formatMoney(retAmt, s.currency)}</small>}</td>
                    <td className="p-3 text-center">{returned >= sold && returned > 0 ? <span className="text-rose-400">Fully Returned</span> : returned > 0 ? <span className="text-amber-400">Partially Returned</span> : <span className="text-emerald-400">Completed</span>}</td>
                    <td className="p-3 text-center space-x-1.5 whitespace-nowrap">
                      <button onClick={() => setView(s)} className="px-2.5 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-bold">View</button>
                      {s.method !== 'Quotation' && (locked ? <span className="text-slate-400 text-[10px]"><i className="fa-solid fa-lock"></i> Locked</span> : <button onClick={() => setRet(s)} disabled={returned >= sold} className="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded disabled:opacity-40">Return</button>)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr className="bg-dark-850"><td colSpan="5" className="p-3 text-right font-bold text-slate-400">Net total:</td><td id="sales-table-total-rev" colSpan="3" className="p-3 font-black text-gold-300">{formatMoney(stats.netUsd / baseRate, base)}{base !== 'USD' ? ` · ${formatMoney(stats.netUsd, 'USD')} USD eq.` : ''}</td></tr></tfoot>
          </table>
        </div>
      </div>
      {mode.kind === 'date' && mode.hasMore && <div id="sales-older-results-controls" className="text-center"><button onClick={loadMore} disabled={loading} className="bg-white/5 hover:bg-white/10 font-bold px-4 py-2 rounded-xl text-xs">Load more</button></div>}

      {view && <ReceiptModal docType={view.method === 'Quotation' ? 'Quotation' : view.method} sale={view} businessId={user.business_id} onClose={() => setView(null)} />}
      {ret && <ReturnModal sale={ret} returns={returns} onClose={() => setRet(null)} onDone={() => { setRet(null); if (mode.kind === 'date') searchDates(); else if (mode.kind === 'receipt') searchReceipt(); else loadLatest(); }} />}
    </section>
  );
}
