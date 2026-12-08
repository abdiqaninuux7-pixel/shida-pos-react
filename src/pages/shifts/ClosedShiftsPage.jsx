// Closed shift reports: latest 30, date search with paging, printable 80mm shift report.
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import { formatMoney } from '../../lib/money';
import Modal from '../../components/ui/Modal';

const PAGE = 30;
const COLS = 'id,business_id,branch_id,employee_id,employee_name,opened_by_name,closed_by_name,shift_type,sales_count,total_revenue,total_revenue_native,currency,exchange_rate_to_usd,items_summary,date,closed_at';
const mapShift = (r) => ({ id: r.id, employeeName: r.employee_name || 'Staff', openedByName: r.opened_by_name || r.employee_name, closedByName: r.closed_by_name || r.employee_name, shiftType: r.shift_type || 'Daily', salesCount: Number(r.sales_count || 0), revenueUsd: Number(r.total_revenue || 0), currency: r.currency || 'USD', revenueNative: Number(r.total_revenue_native ?? Number(r.total_revenue || 0) / Number(r.exchange_rate_to_usd || 1)), rate: Number(r.exchange_rate_to_usd || 1), items: r.items_summary || {}, date: r.date || (r.closed_at ? new Date(r.closed_at).toLocaleString() : '-'), closedAt: r.closed_at });

function ShiftPrintModal({ shift, branchName, onClose }) {
  const items = Object.entries(shift.items).map(([name, v]) => ({ name, qty: Number(v.qty || 0), total: Number(v.total ?? (Number(v.totalUsd || 0) / shift.rate)) }));
  return (
    <Modal id="shift-print-modal" onClose={onClose} className="bg-white text-slate-900 max-w-sm w-full rounded-3xl p-6 shadow-2xl relative">
      <div id="shift-print-area" className="text-xs space-y-2">
        <div className="text-center border-b border-dashed border-slate-300 pb-2"><h3 id="print-shift-title" className="brand-font font-black text-lg text-gold-700">SHIDA SHIFT REPORT</h3><p className="text-[10px] text-slate-500">{branchName}</p><p id="shift-print-date" className="text-[10px] font-mono text-slate-500">{shift.date}</p></div>
        <div id="shift-print-meta" className="space-y-0.5"><div className="flex justify-between"><span>Type</span><b>{shift.shiftType}</b></div><div className="flex justify-between"><span>Opened by</span><b>{shift.openedByName}</b></div><div className="flex justify-between"><span>Closed by</span><b>{shift.closedByName}</b></div><div className="flex justify-between"><span>Sales</span><b id="shift-print-count">{shift.salesCount}</b></div></div>
        <div id="shift-print-items-list" className="border-t border-dashed border-slate-300 pt-2 space-y-1">
          {!items.length && <p className="text-center text-slate-500">No items.</p>}
          {items.map((i) => <div key={i.name} className="flex justify-between gap-2"><span>{i.name} ×{i.qty}</span><span className="font-mono">{formatMoney(i.total, shift.currency)}</span></div>)}
        </div>
        <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5 font-bold">
          <div className="flex justify-between"><span>Net revenue</span><span id="shift-print-revenue" className="font-mono text-gold-700">{formatMoney(shift.revenueNative, shift.currency)}</span></div>
          {shift.currency !== 'USD' && <div className="flex justify-between text-[10px] text-slate-500"><span>USD equivalent</span><span>{formatMoney(shift.revenueUsd, 'USD')}</span></div>}
        </div>
      </div>
      <div className="mt-4 flex gap-2 no-print">
        <button onClick={() => window.print()} className="flex-1 bg-gold-600 text-black font-bold py-2 rounded-xl text-xs">Print</button>
        <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs">Close</button>
      </div>
    </Modal>
  );
}

export default function ClosedShiftsPage() {
  const { user, branch } = useSession();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [search, setSearch] = useState(null); // {from,to,offset,hasMore}
  const [note, setNote] = useState('');
  const [print, setPrint] = useState(null);

  const query = useCallback((f, t, offset) => {
    let q = supabase.from('closed_shifts').select(COLS).eq('business_id', user.business_id).eq('branch_id', user.branch_id).order('closed_at', { ascending: false }).range(offset, offset + PAGE - 1);
    if (f) q = q.gte('closed_at', new Date(`${f}T00:00:00`).toISOString());
    if (t) { const d = new Date(`${t}T00:00:00`); d.setDate(d.getDate() + 1); q = q.lt('closed_at', d.toISOString()); }
    return q;
  }, [user.business_id, user.branch_id]);

  const run = useCallback(async (q, append) => {
    setLoading(true);
    try { const data = (must(await q) || []).map(mapShift); setRows((r) => (append ? [...r, ...data] : data)); return data.length; }
    catch (e) { toast(`Closed shift history could not load: ${e.message}`, 'error'); return 0; }
    finally { setLoading(false); }
  }, [toast]);

  const latest = useCallback(async () => { setSearch(null); await run(query('', '', 0)); setNote(`Showing the latest ${PAGE} closed shifts. Search dates to retrieve older reports.`); }, [run, query]);
  useEffect(() => { latest(); }, [latest]);

  async function doSearch() {
    if (!from && !to) { toast('Choose a From date or To date to search older closed shifts.', 'warning'); return; }
    if (from && to && from > to) { toast('From date cannot be after To date.', 'error'); return; }
    const n = await run(query(from, to, 0));
    setSearch({ from, to, offset: n, hasMore: n === PAGE }); setNote(`${n} closed shifts loaded. Older reports load in groups of ${PAGE}.`);
  }
  async function more() { const n = await run(query(search.from, search.to, search.offset), true); setSearch((s) => ({ ...s, offset: s.offset + n, hasMore: n === PAGE })); }

  return (
    <section id="tab-closed-shifts" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-clock-rotate-left text-gold-500"></i> Closed Shifts</h2>
        <div className="flex flex-wrap items-end gap-2 text-xs">
          <label className="text-slate-400">From<input id="dash-shift-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="block bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-white" /></label>
          <label className="text-slate-400">To<input id="dash-shift-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="block bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-white" /></label>
          <button onClick={doSearch} className="gold-gradient text-black font-bold px-3 py-2 rounded-xl">Search</button>
          <button onClick={() => { setFrom(''); setTo(''); latest(); }} className="bg-white/5 font-bold px-3 py-2 rounded-xl">Reset</button>
        </div>
      </div>
      {note && <p id="closed-shift-cache-note" className="text-[10px] text-slate-500 px-1">{note}</p>}
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5"><tr><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Staff</th><th className="p-3 text-center">Sales</th><th className="p-3 text-right">Revenue</th><th className="p-3 text-center">Action</th></tr></thead>
            <tbody id="dashboard-closed-shifts-tbody" className="divide-y divide-white/5 text-slate-300">
              {loading && !rows.length && <tr><td colSpan="6" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading…</td></tr>}
              {!loading && !rows.length && <tr><td colSpan="6" className="p-4 text-center text-slate-500">No closed shifts found. Search a date range to find older reports.</td></tr>}
              {rows.map((cs) => (
                <tr key={cs.id} className="border-b border-white/5">
                  <td className="p-3">{cs.date}</td><td className="p-3 font-bold text-gold-400">{cs.shiftType}</td>
                  <td className="p-3 text-slate-300"><b>Opened:</b> {cs.openedByName}<small className="block text-slate-500"><b>Closed:</b> {cs.closedByName}</small></td>
                  <td className="p-3 text-center">{cs.salesCount}</td>
                  <td className="p-3 text-right font-bold text-gold-400 font-mono">{formatMoney(cs.revenueNative, cs.currency)}{cs.currency !== 'USD' && <small className="block text-slate-500">{formatMoney(cs.revenueUsd, 'USD')} eq.</small>}</td>
                  <td className="p-3 text-center"><button onClick={() => setPrint(cs)} className="px-2.5 py-1 bg-gold-500/20 text-gold-400 rounded-lg text-xs cursor-pointer"><i className="fa-solid fa-print"></i> Print</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {search?.hasMore && <div id="closed-shifts-older-results-controls" className="text-center"><button onClick={more} disabled={loading} className="bg-white/5 hover:bg-white/10 font-bold px-4 py-2 rounded-xl text-xs">Load more</button></div>}
      {print && <ShiftPrintModal shift={print} branchName={branch?.name} onClose={() => setPrint(null)} />}
    </section>
  );
}
