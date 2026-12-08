// Dashboard: today's net sales/revenue, catalog + low stock, 7-day revenue chart, payment mix, latest closed shifts.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import { formatMoney, rateToUSD } from '../../lib/money';
import { fetchCatalog } from '../pos/usePosData';
import ChartCanvas, { GRID } from '../../components/ui/ChartCanvas';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };

export default function DashboardPage({ goTo }) {
  const { user, branch } = useSession();
  const toast = useToast();
  const [sales, setSales] = useState(null);
  const [returns, setReturns] = useState([]);
  const [products, setProducts] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [lowOpen, setLowOpen] = useState(false);
  const base = branch?.base_currency || 'USD'; const baseRate = rateToUSD(branch, base);

  useEffect(() => {
    let alive = true;
    (async () => {
      const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 6);
      const [s, cat, cs] = await Promise.all([
        supabase.from('sales').select('id,total,total_usd,exchange_rate_to_usd,method,created_at').eq('business_id', user.business_id).eq('branch_id', user.branch_id).gte('created_at', start.toISOString()).neq('method', 'Quotation').order('created_at', { ascending: false }).limit(5000).then(must),
        fetchCatalog(user),
        supabase.from('closed_shifts').select('id,shift_type,sales_count,total_revenue,total_revenue_native,currency,date,closed_by_name,employee_name,closed_at').eq('business_id', user.business_id).eq('branch_id', user.branch_id).order('closed_at', { ascending: false }).limit(5).then(must),
      ]);
      const ids = (s || []).map((x) => x.id); const r = [];
      for (let i = 0; i < ids.length; i += 100) r.push(...(must(await supabase.from('sale_returns').select('sale_id,total,total_amount').in('sale_id', ids.slice(i, i + 100))) || []));
      if (!alive) return;
      setSales(s || []); setReturns(r); setProducts(cat); setShifts(cs || []);
    })().catch((e) => { toast(`Dashboard could not load: ${e.message}`, 'error'); if (alive) setSales([]); });
    return () => { alive = false; };
  }, [user, toast]);

  const stats = useMemo(() => {
    const ret = new Map(); returns.forEach((r) => ret.set(String(r.sale_id), (ret.get(String(r.sale_id)) || 0) + Number(r.total ?? r.total_amount ?? 0)));
    const net = (s) => { const fx = Number(s.exchange_rate_to_usd || 1); return Math.max(0, Number(s.total_usd ?? Number(s.total || 0) * fx) - (ret.get(String(s.id)) || 0) * fx); };
    const list = sales || []; const today = dayKey(new Date());
    const todays = list.filter((s) => dayKey(s.created_at) === today);
    const labels = []; const values = [];
    for (let i = 6; i >= 0; i -= 1) { const d = new Date(); d.setDate(d.getDate() - i); labels.push(d.toLocaleDateString('en-US', { weekday: 'short' })); values.push(Number((list.filter((s) => dayKey(s.created_at) === dayKey(d)).reduce((a, s) => a + net(s), 0) / baseRate).toFixed(2))); }
    const mix = {}; list.forEach((s) => { mix[s.method] = (mix[s.method] || 0) + net(s) / baseRate; });
    return { count: todays.length, revenueUsd: todays.reduce((a, s) => a + net(s), 0), labels, values, mix };
  }, [sales, returns, baseRate]);
  const low = products.filter((p) => p.stock <= 3).sort((a, b) => a.stock - b.stock);

  const lineCfg = useMemo(() => ({ type: 'line', data: { labels: stats.labels, datasets: [{ label: `Revenue (${base})`, data: stats.values, borderColor: '#D4A017', borderWidth: 3, fill: true, backgroundColor: 'rgba(212,160,23,0.1)', tension: 0.3 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatMoney(c.parsed.y, base) } } }, scales: { x: GRID, y: { ...GRID, beginAtZero: true } } } }), [stats, base]);
  const pieCfg = useMemo(() => ({ type: 'doughnut', data: { labels: Object.keys(stats.mix), datasets: [{ data: Object.values(stats.mix).map((v) => Number(v.toFixed(2))), backgroundColor: ['#D4A017', '#8B5CF6', '#3B82F6', '#10B981', '#F43F5E'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } } }), [stats]);

  const Card = ({ icon, label, value, sub, onClick, color }) => (
    <button type="button" onClick={onClick} className="text-left bg-dark-900 border border-white/5 hover:border-gold-500/30 rounded-3xl p-4 shadow-lg transition">
      <div className="flex items-center gap-2 text-slate-400 text-[11px]"><i className={`fa-solid ${icon} ${color}`}></i>{label}</div>
      <div className="text-2xl font-black mt-2">{value}</div>{sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </button>
  );

  return (
    <section id="tab-dashboard" className="tab-content space-y-4 animate-fade">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card icon="fa-receipt" color="text-gold-400" label="Today's sales" value={<span id="dash-sales-count">{sales ? stats.count : '…'}</span>} onClick={() => goTo('sales')} />
        <Card icon="fa-sack-dollar" color="text-emerald-400" label="Today's net revenue" value={<span id="dash-revenue">{formatMoney(stats.revenueUsd / baseRate, base)}</span>} sub={base !== 'USD' ? `USD eq. ${formatMoney(stats.revenueUsd, 'USD')}` : null} onClick={() => goTo('sales')} />
        <Card icon="fa-boxes-stacked" color="text-blue-400" label="Products" value={<span id="dash-products-count">{products.length}</span>} onClick={() => goTo('inventory')} />
        <Card icon="fa-triangle-exclamation" color="text-rose-400" label="Low stock (≤3)" value={<span id="dash-low-stock">{low.length}</span>} onClick={() => setLowOpen(true)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-dark-900 rounded-3xl border border-white/5 p-4"><h3 className="text-xs font-bold mb-3">Revenue · last 7 days ({base})</h3><div className="h-64"><ChartCanvas id="revenueChart" config={lineCfg} /></div></div>
        <div className="bg-dark-900 rounded-3xl border border-white/5 p-4"><h3 className="text-xs font-bold mb-3">Sales by type · 7 days</h3><div className="h-64">{Object.keys(stats.mix).length ? <ChartCanvas id="salesPieChart" config={pieCfg} /> : <p className="text-center text-slate-500 text-xs pt-20">No sales yet.</p>}</div></div>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-white/5"><h3 className="text-xs font-bold">Latest closed shifts</h3><button onClick={() => goTo('closed-shifts')} className="text-[11px] text-gold-400 font-bold">View all <i className="fa-solid fa-arrow-right"></i></button></div>
        <table className="w-full text-xs"><tbody>
          {!shifts.length && <tr><td className="p-4 text-center text-slate-500">No closed shifts yet.</td></tr>}
          {shifts.map((s) => <tr key={s.id} className="border-b border-white/5"><td className="p-3">{s.date || new Date(s.closed_at).toLocaleString()}</td><td className="p-3 text-gold-400 font-bold">{s.shift_type}</td><td className="p-3">{s.closed_by_name || s.employee_name}</td><td className="p-3 text-center">{s.sales_count} sales</td><td className="p-3 text-right font-mono font-bold text-gold-300">{formatMoney(s.total_revenue_native ?? s.total_revenue, s.currency || 'USD')}</td></tr>)}
        </tbody></table>
      </div>
      {lowOpen && (
        <Modal id="shida-low-stock-modal" onClose={() => setLowOpen(false)} className="bg-dark-900 border border-white/10 text-white max-w-2xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade max-h-[90vh] overflow-y-auto">
          <ModalHeader title="Low stock" subtitle={`${low.length} product${low.length === 1 ? '' : 's'}`} onClose={() => setLowOpen(false)} />
          {low.length ? (
            <table className="w-full text-left text-xs"><thead className="bg-dark-850 text-slate-400 uppercase"><tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3 text-right">Stock</th><th className="p-3 text-right">Status</th></tr></thead>
              <tbody>{low.map((p) => <tr key={p.id} className="border-t border-white/5"><td className="p-3 font-bold">{p.name}</td><td className="p-3 text-slate-400">{p.category}</td><td className={`p-3 text-right font-black ${p.stock <= 0 ? 'text-rose-400' : 'text-amber-300'}`}>{p.stock}</td><td className="p-3 text-right"><span className={`rounded-lg px-2 py-1 ${p.stock <= 0 ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'}`}>{p.stock <= 0 ? 'Out of stock' : 'Low stock'}</span></td></tr>)}</tbody></table>
          ) : <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center text-sm text-emerald-300"><i className="fa-solid fa-circle-check mr-2"></i>No low-stock products in this branch.</div>}
        </Modal>
      )}
    </section>
  );
}
