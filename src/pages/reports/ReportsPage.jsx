// Branch profit & loss by month/year: net revenue, COGS (minus returned COGS), gross/net profit, expenses, supplier purchases.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import { formatMoney, rateToUSD } from '../../lib/money';
import { printSection } from '../../lib/print';
import ChartCanvas, { GRID } from '../../components/ui/ChartCanvas';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

async function pages(build, cap = 100000) {
  const out = [];
  for (let off = 0; off < cap; off += 1000) { const p = must(await build().range(off, off + 999)) || []; out.push(...p); if (p.length < 1000) return out; }
  throw new Error('This report is too large. Narrow the date filters for a complete report.');
}
async function batches(ids, fn) { const out = []; for (let i = 0; i < ids.length; i += 100) out.push(...(must(await fn(ids.slice(i, i + 100))) || [])); return out; }

export default function ReportsPage() {
  const { user, branch } = useSession();
  const toast = useToast();
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth()));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [data, setData] = useState(null);
  const base = branch?.base_currency || 'USD'; const baseRate = rateToUSD(branch, base);

  useEffect(() => {
    let alive = true; setData(null);
    (async () => {
      let start = null; let end = null;
      if (year !== 'all') { const y = Number(year); start = new Date(y, month === 'all' ? 0 : Number(month), 1); end = month === 'all' ? new Date(y + 1, 0, 1) : new Date(y, Number(month) + 1, 1); }
      else if (month !== 'all') { const y = now.getFullYear(); start = new Date(y, Number(month), 1); end = new Date(y, Number(month) + 1, 1); }
      const range = (q, col) => (start ? q.gte(col, col === 'created_at' ? start.toISOString() : start.toISOString().slice(0, 10)).lt(col, col === 'created_at' ? end.toISOString() : end.toISOString().slice(0, 10)) : q);
      const [sales, expenses, purchases] = await Promise.all([
        pages(() => range(supabase.from('sales').select('id,total,total_usd,currency,exchange_rate_to_usd,method,created_at').eq('business_id', user.business_id).eq('branch_id', user.branch_id).neq('method', 'Quotation'), 'created_at').order('created_at', { ascending: false })),
        pages(() => range(supabase.from('expenses').select('description,amount,amount_usd,exchange_rate_to_usd,expense_date').eq('business_id', user.business_id).eq('branch_id', user.branch_id), 'expense_date').order('expense_date', { ascending: false })),
        pages(() => range(supabase.from('purchases').select('total_amount,total_usd,paid_amount,paid_amount_usd,exchange_rate_to_usd,purchase_date').eq('business_id', user.business_id).eq('branch_id', user.branch_id).eq('is_opening_stock', false), 'purchase_date').order('purchase_date', { ascending: false })),
      ]);
      const ids = sales.map((s) => s.id);
      const [items, returns] = await Promise.all([
        batches(ids, (b) => supabase.from('sale_items').select('sale_id,product_id,variant_id,qty,quantity,cost_price,unit_cost').in('sale_id', b)),
        batches(ids, (b) => supabase.from('sale_returns').select('id,sale_id,total,total_amount').in('sale_id', b)),
      ]);
      const returnItems = await batches(returns.map((r) => r.id), (b) => supabase.from('sale_return_items').select('return_id,product_id,variant_id,qty,quantity').in('return_id', b));
      if (alive) setData({ sales, expenses, purchases, items, returns, returnItems });
    })().catch((e) => { toast(e.message || 'Reports could not be refreshed.', 'error'); if (alive) setData({ sales: [], expenses: [], purchases: [], items: [], returns: [], returnItems: [] }); });
    return () => { alive = false; };
  }, [user.business_id, user.branch_id, month, year, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = useMemo(() => {
    if (!data) return null;
    const rate = new Map(data.sales.map((s) => [String(s.id), Number(s.exchange_rate_to_usd || 1)]));
    const retBySale = {}; data.returns.forEach((x) => { retBySale[x.sale_id] = (retBySale[x.sale_id] || 0) + Number(x.total ?? x.total_amount ?? 0); });
    const revenue = data.sales.reduce((a, s) => { const fx = Number(s.exchange_rate_to_usd || 1); return a + Math.max(0, Number(s.total_usd ?? Number(s.total || 0) * fx) - (retBySale[s.id] || 0) * fx); }, 0);
    const soldCogs = data.items.reduce((a, i) => a + Number(i.qty ?? i.quantity ?? 1) * Number(i.cost_price ?? i.unit_cost ?? 0), 0);
    const idx = {}; data.items.forEach((i) => { const k = `${i.sale_id}:${i.product_id}:${i.variant_id || ''}`; idx[k] ||= { q: 0, c: 0 }; const q = Number(i.qty ?? i.quantity ?? 1); idx[k].q += q; idx[k].c += q * Number(i.cost_price ?? i.unit_cost ?? 0); });
    const retSale = new Map(data.returns.map((x) => [x.id, x.sale_id]));
    const returnedCogs = data.returnItems.reduce((a, i) => { const s = idx[`${retSale.get(i.return_id)}:${i.product_id}:${i.variant_id || ''}`]; return a + Number(i.qty ?? i.quantity ?? 1) * (s && s.q > 0 ? s.c / s.q : 0); }, 0);
    const cogs = Math.max(0, soldCogs - returnedCogs);
    const operating = data.expenses.filter((e) => !/^\s*Stock Purchase:/i.test(String(e.description || ''))).reduce((a, e) => a + Number(e.amount_usd ?? Number(e.amount || 0) * Number(e.exchange_rate_to_usd || 1)), 0);
    const pur = data.purchases.reduce((a, p) => a + Number(p.total_usd ?? Number(p.total_amount || 0) * Number(p.exchange_rate_to_usd || 1)), 0);
    const due = data.purchases.reduce((a, p) => { const t = Number(p.total_usd ?? Number(p.total_amount || 0) * Number(p.exchange_rate_to_usd || 1)); const pd = Number(p.paid_amount_usd ?? Number(p.paid_amount || 0) * Number(p.exchange_rate_to_usd || 1)); return a + Math.max(0, t - pd); }, 0);
    const native = {}; data.sales.forEach((s) => { native[s.currency || 'USD'] = (native[s.currency || 'USD'] || 0) + Math.max(0, Number(s.total || 0) - (retBySale[s.id] || 0)); });
    void rate;
    return { revenue, cogs, gross: revenue - cogs, operating, net: revenue - cogs - operating, pur, due, native, count: data.sales.length };
  }, [data]);

  const chart = useMemo(() => (r ? { type: 'bar', data: { labels: ['Net Revenue', 'Net COGS', 'Gross Profit', 'Operating Expenses', 'Net Profit'], datasets: [{ label: base, data: [r.revenue, r.cogs, r.gross, r.operating, r.net].map((v) => v / baseRate), backgroundColor: ['#D4A017', '#F59E0B', '#FFE896', '#F43F5E', '#B6840F'], borderRadius: 8 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatMoney(c.parsed.y, base) } } }, scales: { x: GRID, y: GRID } } } : null), [r, base, baseRate]);
  const years = []; for (let y = now.getFullYear(); y >= 2024; y -= 1) years.push(String(y));
  const card = (label, usd, color, extra) => (
    <div className="bg-dark-950 p-4 rounded-2xl border border-white/5"><div className="text-slate-400">{label}</div><div className={`text-xl font-bold mt-1 ${color}`}>{formatMoney(usd / baseRate, base)}</div><small className="block text-slate-500 mt-1">USD equivalent: {formatMoney(usd, 'USD')}{extra ? ` · ${extra}` : ''}</small></div>
  );

  return (
    <section id="tab-reports" className="tab-content space-y-4 animate-fade">
      <div id="reports-print-area" className="bg-dark-900 rounded-3xl border border-white/5 p-4 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h2 className="text-sm font-bold"><i className="fa-solid fa-chart-pie text-gold-500"></i> Branch Profit &amp; Loss Reports ({base} primary · USD equivalent)</h2>
          <div className="flex gap-2 no-print">
            <select id="reports-month-select" value={month} onChange={(e) => setMonth(e.target.value)} className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-xs"><option value="all">All months</option>{MONTHS.map((m, i) => <option key={m} value={String(i)}>{m}</option>)}</select>
            <select id="reports-year-select" value={year} onChange={(e) => setYear(e.target.value)} className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-xs"><option value="all">All years</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            <button onClick={() => printSection('reports-print-area')} className="bg-white/5 font-bold px-3 py-1.5 rounded-xl text-xs"><i className="fa-solid fa-print"></i> Print</button>
          </div>
        </div>
        {!r ? <div className="text-center py-10 text-slate-500 text-xs"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Building report…</div> : (
          <>
            <div id="reports-summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="col-span-full text-[10px] text-slate-500">{branch?.name} · {r.count} sales · Native net sales: <b className="text-slate-300">{Object.entries(r.native).map(([c, v]) => formatMoney(v, c)).join(' · ') || 'No sales'}</b></div>
              {card(`Net Revenue (${base})`, r.revenue, 'text-gold-400')}
              {card(`Net COGS (${base})`, r.cogs, 'text-amber-400')}
              {card(`Gross Profit (${base})`, r.gross, 'text-gold-300')}
              {card(`Operating Expenses (${base})`, r.operating, 'text-rose-500')}
              {card(`Net Profit (${base})`, r.net, 'text-amber-500')}
              {card(`Supplier Purchases (${base})`, r.pur, 'text-sky-400', 'Informational, not deducted again from profit')}
              {card(`Supplier Balance Due (${base})`, r.due, 'text-orange-400')}
            </div>
            <div className="h-72"><ChartCanvas id="reportsBarChart" config={chart} /></div>
          </>
        )}
      </div>
    </section>
  );
}
