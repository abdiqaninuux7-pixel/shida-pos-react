// Customer profiles built from recorded sales (name + phone), with full purchase history per customer.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import { formatMoney, rateToUSD } from '../../lib/money';
import { SALE_COLS, hydrateSales } from '../../lib/salesData';
import Modal from '../../components/ui/Modal';
import { WhatsAppButton, customerMessage, useWhatsApp } from '../../lib/whatsapp';

const norm = (s) => String(s || '').trim().toLowerCase();

function CustomerDetail({ customer, onClose }) {
  const { user, branch } = useSession();
  const [sales, setSales] = useState(null);
  const base = branch?.base_currency || 'USD'; const baseRate = rateToUSD(branch, base);
  useEffect(() => {
    let q = supabase.from('sales').select(SALE_COLS).eq('business_id', user.business_id).eq('branch_id', user.branch_id).neq('method', 'Quotation').order('created_at', { ascending: false }).limit(500);
    q = customer.name === 'Walk-in Customer' ? q.or('customer_name.is.null,customer_name.eq.Walk-in,customer_name.eq.Walk-in Customer') : q.eq('customer_name', customer.name);
    q.then(must).then((rows) => hydrateSales((rows || []).filter((s) => String(s.phone || '-') === String(customer.phone)))).then((h) => setSales(h.sales)).catch(() => setSales([]));
  }, [customer, user.business_id, user.branch_id]);
  const totalUsd = (sales || []).reduce((a, s) => a + s.totalUsd, 0);
  const itemCount = (sales || []).reduce((a, s) => a + s.items.reduce((n, i) => n + i.qty, 0), 0);
  return (
    <Modal id="shida-customer-detail" onClose={onClose} className="bg-dark-900 border border-white/10 text-white max-w-3xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
      <div className="flex items-center justify-between"><div><h3 id="rg-customer-title" className="font-extrabold text-lg text-gold-400">{customer.name}</h3><p id="rg-customer-phone" className="text-xs text-slate-400">Phone: {customer.phone}</p></div><button onClick={onClose} className="text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {[['Visits', sales ? sales.length : '…'], ['Total spent', `${formatMoney(totalUsd / baseRate, base)}`], ['Items', itemCount], ['Last visit', sales?.[0]?.date || '—']].map(([l, v]) => <div key={l} className="bg-dark-950 rounded-xl p-3 border border-white/5"><div className="text-[10px] text-slate-400">{l}</div><div className="font-bold text-gold-300 mt-1">{v}</div></div>)}
      </div>
      <table className="w-full text-xs">
        <thead className="text-slate-400 border-b border-white/10"><tr><th className="p-3 text-left">Date</th><th className="p-3 text-left">Receipt</th><th className="p-3 text-left">Items</th><th className="p-3 text-right">Total</th></tr></thead>
        <tbody id="rg-customer-purchases">
          {!sales && <tr><td colSpan="4" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin"></i></td></tr>}
          {sales && !sales.length && <tr><td colSpan="4" className="p-4 text-center text-slate-400">No purchase history found for this customer.</td></tr>}
          {sales?.map((s) => <tr key={s.id} className="border-b border-white/10"><td className="p-3">{s.date}</td><td className="p-3 font-mono">{s.invoiceNumber}</td><td className="p-3">{s.items.map((i) => `${i.name}${i.variantName ? ` · ${i.variantName}` : ''} ×${i.qty}`).join(', ') || '—'}</td><td className="p-3 text-right font-bold text-amber-400">{formatMoney(s.total, s.currency)}<small className="block text-slate-500">{formatMoney(s.totalUsd, 'USD')} eq.</small></td></tr>)}
        </tbody>
      </table>
    </Modal>
  );
}

export default function CustomersPage() {
  const { user, branch } = useSession();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const wa = useWhatsApp();
  const base = branch?.base_currency || 'USD'; const baseRate = rateToUSD(branch, base);

  useEffect(() => {
    let alive = true;
    (async () => {
      const all = [];
      for (let off = 0; off < 20000; off += 1000) {
        const page = must(await supabase.from('sales').select('customer_name,phone,total,total_usd,exchange_rate_to_usd,method,created_at').eq('business_id', user.business_id).eq('branch_id', user.branch_id).order('created_at', { ascending: false }).range(off, off + 999)) || [];
        all.push(...page); if (page.length < 1000) break;
      }
      if (alive) setRows(all);
    })().catch((e) => { toast(`Customers could not be loaded: ${e.message}`, 'error'); if (alive) setRows([]); });
    return () => { alive = false; };
  }, [user.business_id, user.branch_id, toast]);

  const customers = useMemo(() => {
    const map = new Map();
    (rows || []).forEach((s) => {
      if (s.method === 'Quotation') return;
      const name = s.customer_name && s.customer_name !== 'Walk-in' ? s.customer_name : 'Walk-in Customer';
      const phone = s.phone || '-'; const key = `${norm(name)}|${phone}`;
      if (!map.has(key)) map.set(key, { name, phone, visits: 0, usd: 0, last: s.created_at });
      const c = map.get(key); c.visits += 1; c.usd += Number(s.total_usd ?? Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1));
    });
    const q = norm(query);
    return [...map.values()].filter((c) => !q || norm(c.name).includes(q) || c.phone.toLowerCase().includes(q)).sort((a, b) => b.usd - a.usd);
  }, [rows, query]);

  return (
    <section id="tab-customers" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-users text-gold-500"></i> Customers <span className="text-[10px] text-slate-400 font-normal">{customers.length}</span></h2>
        <input id="customer-search-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or phone…" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs w-56" />
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5"><tr><th className="p-3">Customer</th><th className="p-3">Phone</th><th className="p-3 text-center">Visits</th><th className="p-3 text-right">Total Spent ({base})</th><th className="p-3">Last visit</th><th className="p-3"></th></tr></thead>
            <tbody id="customers-table-body" className="divide-y divide-white/5 text-slate-300">
              {!rows && <tr><td colSpan="6" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading…</td></tr>}
              {rows && !customers.length && <tr><td colSpan="6" className="p-4 text-center text-slate-500">{query ? 'No matching customers found.' : 'No customer profiles recorded yet.'}</td></tr>}
              {customers.map((c) => (
                <tr key={`${c.name}|${c.phone}`} onClick={() => setOpen(c)} title="Click to view complete purchase history" className="border-b border-white/5 cursor-pointer hover:bg-white/5">
                  <td className="p-3 font-bold">{c.name}</td><td className="p-3 text-slate-400">{c.phone}</td><td className="p-3 text-center">{c.visits}</td>
                  <td className="p-3 text-right font-bold text-gold-400 font-mono">{formatMoney(c.usd / baseRate, base)}{base !== 'USD' && <small className="block text-slate-500">{formatMoney(c.usd, 'USD')} USD eq.</small>}</td>
                  <td className="p-3 text-slate-400">{c.last ? new Date(c.last).toLocaleDateString() : '—'}</td>
                  <td className="p-3">{c.name !== 'Walk-in Customer' && <WhatsAppButton title="Chat with customer" onClick={() => wa.share(c.phone, customerMessage(c.name, wa.branchName), 'Contact Customer')} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {open && <CustomerDetail customer={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
