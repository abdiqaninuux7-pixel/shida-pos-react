// Supplier purchases per branch (Admin picks branch): new purchase (adds stock), supplier payments, opening stock entry.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { CURRENCY_NAMES, allowedCurrencies, formatMoney, rateToUSD } from '../../lib/money';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const PAGE = 100;
const today = () => new Date().toISOString().slice(0, 10);
const cls = 'w-full bg-dark-950 border border-white/10 rounded-lg p-2 text-white';
const payMethods = (b) => (b?.code === 'UK' ? [['Cash', 'Cash'], ['Card', 'Card'], ['Bank', 'Bank Transfer'], ['Other', 'Other']] : [['Cash', 'Cash'], ['Zaad', 'ZAAD'], ['eDahab', 'EDAHAB'], ['Bank', 'Bank Transfer'], ['Other', 'Other']]);
const defaultCur = (b) => { const a = allowedCurrencies(b); return a.includes(b?.base_currency) ? b.base_currency : a[0]; };

async function loadBranchProducts(user, branchId) {
  const [pr, ir] = await Promise.all([
    supabase.from('products').select('id,name,size,color,cost_price,stock,is_active').eq('business_id', user.business_id).eq('branch_id', branchId).eq('is_active', true).order('name'),
    supabase.from('inventory_levels').select('product_id,variant_id,quantity').eq('business_id', user.business_id).eq('branch_id', branchId),
  ]);
  const prods = must(pr) || []; const inv = must(ir) || [];
  const ids = prods.map((p) => p.id); let variants = [];
  for (let i = 0; i < ids.length; i += 100) variants.push(...(must(await supabase.from('product_variants').select('id,product_id,variant_name,cost_price,is_active').eq('business_id', user.business_id).eq('is_active', true).in('product_id', ids.slice(i, i + 100)).order('created_at')) || []));
  const stock = new Map(inv.map((x) => [`${x.product_id}:${x.variant_id || 'simple'}`, Number(x.quantity || 0)]));
  const by = {}; variants.forEach((v) => (by[v.product_id] ||= []).push({ ...v, stock: stock.get(`${v.product_id}:${v.id}`) || 0 }));
  return prods.map((p) => { const vs = by[p.id] || []; return { ...p, id: String(p.id), costPrice: Number(p.cost_price || 0), stock: vs.length ? vs.reduce((a, v) => a + v.stock, 0) : (stock.get(`${p.id}:simple`) || 0), variants: vs }; });
}

function PurchaseModal({ branch, products, onClose, onSaved }) {
  const { user } = useSession();
  const toast = useToast();
  const [currency, setCurrency] = useState(defaultCur(branch));
  const r = (c) => rateToUSD(branch, c);
  const newLine = () => ({ key: Math.random(), productId: '', variantId: '', qty: '1', cost: '0' });
  const [lines, setLines] = useState([newLine()]);
  const [supplier, setSupplier] = useState(''); const [date, setDate] = useState(today());
  const [discount, setDiscount] = useState('0'); const [paid, setPaid] = useState('0');
  const [method, setMethod] = useState(payMethods(branch)[0][0]);
  const [busy, setBusy] = useState(false);
  const subtotal = lines.reduce((s, l) => s + Math.max(0, Number(l.qty) || 0) * Math.max(0, Number(l.cost) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));
  const upd = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function changeCurrency(next) {
    const f = r(currency) / r(next);
    setLines((ls) => ls.map((l) => ({ ...l, cost: (Number(l.cost || 0) * f).toFixed(2) })));
    setDiscount((d) => (Number(d || 0) * f).toFixed(2)); setPaid((p) => (Number(p || 0) * f).toFixed(2));
    setCurrency(next);
  }
  function pickProduct(key, id) {
    const p = products.find((x) => x.id === id);
    const v = p?.variants[0];
    const usd = Number(v?.cost_price ?? p?.costPrice ?? 0);
    upd(key, { productId: id, variantId: v?.id || '', cost: (usd / r(currency)).toFixed(2) });
  }
  async function save() {
    try {
      const name = supplier.trim(); if (!name) throw new Error('Enter supplier name.');
      const raw = lines.filter((l) => l.productId).map((l) => ({ product_id: l.productId, variant_id: l.variantId || null, quantity: Number(l.qty), unit_cost: Number(l.cost) }));
      if (!raw.length) throw new Error('Add at least one product.');
      if (raw.some((x) => !Number.isInteger(x.quantity) || x.quantity < 1 || !Number.isFinite(x.unit_cost) || x.unit_cost < 0)) throw new Error('Check item quantities and costs.');
      const d = Math.max(0, Number(discount) || 0); const pd = Math.max(0, Number(paid) || 0);
      if (d > subtotal) throw new Error('Discount cannot exceed subtotal.');
      if (pd > total) throw new Error('Paid amount cannot exceed purchase total.');
      if (total <= 0) throw new Error('Purchase total must be greater than zero.');
      const factor = total / subtotal;
      const items = raw.map((x) => ({ ...x, unit_cost: Number((x.unit_cost * factor).toFixed(6)) }));
      setBusy(true);
      const existing = must(await supabase.from('suppliers').select('id').eq('business_id', user.business_id).eq('branch_id', branch.id).ilike('name', name).limit(1).maybeSingle());
      const supplierId = existing?.id || must(await supabase.from('suppliers').insert([{ business_id: user.business_id, branch_id: branch.id, name }]).select('id').single()).id;
      const number = `PUR-${new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      await rpc('process_purchase_for_branch', { p_purchase_number: number, p_supplier_id: supplierId, p_purchase_date: date, p_items: items, p_paid_amount: pd, p_payment_method: method, p_branch_id: branch.id, p_currency: currency });
      toast(`Purchase saved for ${branch.name} in ${currency}. Stock and supplier balance updated.`, 'success'); playBeep('success');
      onSaved();
    } catch (e) { toast(e.message || 'Purchase could not be saved.', 'error'); playBeep('error'); }
    finally { setBusy(false); }
  }

  return (
    <Modal id="purchase-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-4xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
      <ModalHeader title="New Purchase" subtitle={`Branch: ${branch.name}`} onClose={busy ? undefined : onClose} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="text-slate-400">Supplier<input id="purchase-supplier" value={supplier} onChange={(e) => setSupplier(e.target.value)} className={`${cls} mt-1`} /></label>
        <label className="text-slate-400">Date<input id="purchase-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${cls} mt-1`} /></label>
        <label className="text-slate-400">Currency<select id="purchase-currency" value={currency} onChange={(e) => changeCurrency(e.target.value)} className={`${cls} mt-1`}>{allowedCurrencies(branch).map((c) => <option key={c} value={c}>{c} ({CURRENCY_NAMES[c] || c})</option>)}</select></label>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-xs">
        <thead className="text-slate-400"><tr><th className="p-2 text-left">Product</th><th className="p-2 text-left">Option</th><th className="p-2">Qty</th><th className="p-2">Unit cost ({currency})</th><th className="p-2 text-right">Total</th><th></th></tr></thead>
        <tbody id="purchase-lines">
          {lines.map((l) => {
            const p = products.find((x) => x.id === l.productId);
            return (
              <tr key={l.key} className="border-t border-white/5">
                <td className="p-2 min-w-[190px]"><select value={l.productId} onChange={(e) => pickProduct(l.key, e.target.value)} className={cls}><option value="">Select product</option>{products.map((x) => <option key={x.id} value={x.id}>{x.name}{x.size ? ` · ${x.size}` : ''} (Stock: {x.stock})</option>)}</select></td>
                <td className="p-2 min-w-[130px]">{p?.variants.length ? <select value={l.variantId} onChange={(e) => { const v = p.variants.find((x) => x.id === e.target.value); upd(l.key, { variantId: e.target.value, cost: (Number(v?.cost_price ?? p.costPrice) / r(currency)).toFixed(2) }); }} className={cls}>{p.variants.map((v) => <option key={v.id} value={v.id}>{v.variant_name} (Stock: {v.stock})</option>)}</select> : <span className="text-slate-500">—</span>}</td>
                <td className="p-2"><input type="number" min="1" step="1" value={l.qty} onChange={(e) => upd(l.key, { qty: e.target.value })} className={`${cls} w-20 text-right`} /></td>
                <td className="p-2"><input type="number" min="0" step="any" value={l.cost} onChange={(e) => upd(l.key, { cost: e.target.value })} className={`${cls} w-28 text-right`} /></td>
                <td className="p-2 text-right font-mono">{formatMoney((Number(l.qty) || 0) * (Number(l.cost) || 0), currency)}</td>
                <td className="p-2"><button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} disabled={lines.length === 1} className="text-rose-400 disabled:opacity-30"><i className="fa-solid fa-xmark"></i></button></td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      <button type="button" onClick={() => setLines((ls) => [...ls, newLine()])} className="text-gold-400 font-bold text-xs"><i className="fa-solid fa-plus mr-1"></i>Add line</button>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <label className="text-slate-400">Discount ({currency})<input id="purchase-discount" type="number" min="0" step="any" value={discount} onChange={(e) => setDiscount(e.target.value)} className={`${cls} mt-1`} /></label>
        <label className="text-slate-400">Paid now ({currency})<input id="purchase-paid" type="number" min="0" step="any" value={paid} onChange={(e) => setPaid(e.target.value)} className={`${cls} mt-1`} /></label>
        <label className="text-slate-400">Payment method<select id="purchase-payment-method" value={method} onChange={(e) => setMethod(e.target.value)} className={`${cls} mt-1`}>{payMethods(branch).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        <div className="bg-dark-950 rounded-xl p-2 border border-white/5"><div className="text-slate-400">Total <b id="purchase-modal-total" className="text-gold-300 font-mono">{formatMoney(total, currency)}</b></div><div className="text-slate-400">Balance <b id="purchase-modal-balance" className="text-rose-400 font-mono">{formatMoney(Math.max(0, total - (Number(paid) || 0)), currency)}</b></div></div>
      </div>
      <div className="flex gap-2"><button onClick={onClose} disabled={busy} className="px-5 py-2.5 bg-white/5 rounded-xl font-bold text-xs">Cancel</button><button id="purchase-save-btn" onClick={save} disabled={busy} className="flex-1 gold-gradient text-black font-extrabold py-2.5 rounded-xl text-xs">{busy ? 'Saving...' : 'Save Purchase'}</button></div>
    </Modal>
  );
}

function PurchasePayModal({ branch, purchase, onClose, onSaved }) {
  const toast = useToast();
  const due = Number(purchase.total_amount || 0) - Number(purchase.paid_amount || 0);
  const dueUsd = due * Number(purchase.exchange_rate_to_usd || 1);
  const [currency, setCurrency] = useState(defaultCur(branch));
  const amt = (c) => (dueUsd / rateToUSD(branch, c)).toFixed(2);
  const [amount, setAmount] = useState(() => amt(defaultCur(branch)));
  const [method, setMethod] = useState('Cash');
  const [busy, setBusy] = useState(false);
  async function save() {
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0 || a * rateToUSD(branch, currency) > dueUsd + 0.02) { toast('Enter a valid payment that does not exceed the remaining balance.', 'error'); return; }
    setBusy(true);
    try {
      const data = await rpc('process_purchase_payment_for_branch', { p_purchase_id: purchase.id, p_amount: a, p_currency: currency, p_payment_method: method, p_branch_id: branch.id });
      toast(`Supplier payment recorded: ${formatMoney(a, currency)}${data?.amount_usd != null ? ` (${formatMoney(data.amount_usd, 'USD')} USD equivalent)` : ''}.`, 'success');
      onSaved();
    } catch (e) { toast(e.message || 'Could not record supplier payment.', 'error'); }
    finally { setBusy(false); }
  }
  return (
    <Modal id="purchase-pay-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
      <ModalHeader title="Pay Supplier" subtitle={purchase.supplier_name || 'Supplier'} onClose={busy ? undefined : onClose} />
      <div className="bg-dark-950 rounded-xl p-3 text-xs flex justify-between"><span className="text-slate-400">Remaining</span><b id="purchase-pay-remaining" className="text-rose-400 font-mono">{formatMoney(due, purchase.currency || 'USD')}</b></div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label className="text-slate-400">Currency<select id="purchase-pay-currency" value={currency} onChange={(e) => { setCurrency(e.target.value); setAmount(amt(e.target.value)); }} className={`${cls} mt-1`}>{allowedCurrencies(branch).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="text-slate-400">Method<select id="purchase-pay-method" value={method} onChange={(e) => setMethod(e.target.value)} className={`${cls} mt-1`}>{payMethods(branch).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      </div>
      <label className="block text-xs text-slate-400">Amount ({currency})<input id="purchase-pay-amount" type="number" step="any" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${cls} mt-1 font-mono`} /></label>
      <div className="flex gap-2"><button onClick={onClose} disabled={busy} className="flex-1 bg-white/5 py-2.5 rounded-xl font-bold text-xs">Cancel</button><button id="purchase-pay-save-btn" onClick={save} disabled={busy} className="flex-1 gold-gradient text-black py-2.5 rounded-xl font-extrabold text-xs">{busy ? 'Recording...' : 'Record Payment'}</button></div>
    </Modal>
  );
}

function OpeningStockModal({ branch, products, onClose, onSaved }) {
  const toast = useToast();
  const [currency, setCurrency] = useState(defaultCur(branch));
  const [date, setDate] = useState(today());
  const r = (c) => rateToUSD(branch, c);
  const [rows, setRows] = useState(() => products.flatMap((p) => (p.variants.length
    ? p.variants.map((v) => ({ key: `${p.id}:${v.id}`, productId: p.id, variantId: v.id, name: p.name, label: v.variant_name || 'Variant', usd: Number(v.cost_price ?? p.costPrice ?? 0) }))
    : [{ key: `${p.id}:`, productId: p.id, variantId: '', name: p.name, label: [p.size, p.color].filter(Boolean).join(' / ') || 'Standard', usd: p.costPrice }]))
    .map((x) => ({ ...x, qty: '0', cost: x.usd > 0 ? (x.usd / r(defaultCur(branch))).toFixed(2) : '0' })));
  const [busy, setBusy] = useState(false);
  const set = (key, patch) => setRows((rs) => rs.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const sum = useMemo(() => { const ps = new Set(); let units = 0; let value = 0; let unknown = 0; rows.forEach((x) => { const q = Math.max(0, Number(x.qty) || 0); const c = Math.max(0, Number(x.cost) || 0); if (q > 0) { ps.add(x.productId); units += q; if (c > 0) value += q * c; else unknown += 1; } }); return { products: ps.size, units, value, unknown }; }, [rows]);
  function changeCurrency(next) { const f = r(currency) / r(next); setRows((rs) => rs.map((x) => ({ ...x, cost: (Number(x.cost || 0) * f).toFixed(2) }))); setCurrency(next); }
  async function confirm() {
    try {
      const items = rows.filter((x) => Number(x.qty) > 0).map((x) => ({ product_id: x.productId, variant_id: x.variantId || null, quantity: Number(x.qty), unit_cost: Number(x.cost || 0) }));
      if (!items.length) throw new Error('Geli ugu yaraan hal badeeco oo tiro leh.');
      if (items.some((x) => !Number.isInteger(x.quantity) || x.quantity <= 0 || !Number.isFinite(x.unit_cost) || x.unit_cost < 0)) throw new Error('Hubi tirada iyo cost-ka badeecooyinka.');
      setBusy(true);
      const ref = `OPENING-${date.replace(/-/g, '')}-${String(branch.code || branch.name || 'BR').replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const data = await rpc('confirm_opening_stock_for_branch', { p_purchase_number: ref, p_items: items, p_purchase_date: date, p_branch_id: branch.id, p_currency: currency });
      if (data?.inventory_updated !== true) throw new Error(data?.message || 'Opening stock lama xaqiijin.');
      toast(`Opening Stock waa la xaqiijiyey: ${data.total_units} units · ${branch.name}. Inventory waa la kordhiyey.`, 'success'); playBeep('success');
      onSaved();
    } catch (e) { toast(e.message || 'Opening Stock lama xaqiijin.', 'error'); playBeep('error'); }
    finally { setBusy(false); }
  }
  return (
    <Modal id="opening-stock-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-4xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
      <ModalHeader title="Opening Stock" subtitle={`Branch: ${branch.name} · Ku qor tirada alaabta hadda kuu taal`} onClose={busy ? undefined : onClose} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {[['Products', sum.products], ['Units', sum.units.toLocaleString('en-US')], ['Value', formatMoney(sum.value, currency)], ['No cost', sum.unknown]].map(([l, v]) => <div key={l} className="bg-dark-950 rounded-xl p-2.5 border border-white/5"><div className="text-[10px] text-slate-400">{l}</div><div className="font-bold text-gold-300">{v}</div></div>)}
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label className="text-slate-400">Date<input id="opening-stock-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${cls} mt-1`} /></label>
        <label className="text-slate-400">Currency<select id="opening-stock-currency" value={currency} onChange={(e) => changeCurrency(e.target.value)} className={`${cls} mt-1`}>{allowedCurrencies(branch).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      </div>
      <div className="overflow-x-auto max-h-[45vh]"><table className="w-full text-xs">
        <thead className="text-slate-400 sticky top-0 bg-dark-900"><tr><th className="p-2 text-left">Product</th><th className="p-2 text-left">Option</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Unit cost</th><th className="p-2 text-right">Value</th></tr></thead>
        <tbody id="opening-stock-lines">
          {!rows.length && <tr><td colSpan="5" className="p-5 text-center text-slate-500">Branch-kan weli badeeco laguma darin. Marka hore samee Products, kadib halkan ku qor tiradooda.</td></tr>}
          {rows.map((x) => (
            <tr key={x.key} className="border-t border-white/5"><td className="p-2 font-bold">{x.name}</td><td className="p-2 text-slate-300">{x.label}</td>
              <td className="p-2 text-right"><input type="number" min="0" step="1" value={x.qty} onChange={(e) => set(x.key, { qty: e.target.value })} className={`${cls} w-24 text-right`} /></td>
              <td className="p-2 text-right"><input type="number" min="0" step="0.01" value={x.cost} onChange={(e) => set(x.key, { cost: e.target.value })} className={`${cls} w-28 text-right`} /></td>
              <td className="p-2 text-right font-bold">{formatMoney((Number(x.qty) || 0) * (Number(x.cost) || 0), currency)}</td></tr>
          ))}
        </tbody>
      </table></div>
      <div className="flex gap-2"><button onClick={onClose} disabled={busy} className="px-5 py-2.5 bg-white/5 rounded-xl font-bold text-xs">Cancel</button><button id="opening-stock-confirm-btn" onClick={confirm} disabled={busy} className="flex-1 gold-gradient text-black font-extrabold py-2.5 rounded-xl text-xs">{busy ? 'Confirming…' : 'Confirm Opening Stock & Add Inventory'}</button></div>
    </Modal>
  );
}

function groupMoney(rows, key, fallback) {
  const sums = {}; rows.forEach((x) => { const c = x.currency || 'USD'; sums[c] = (sums[c] || 0) + Number(x[key] || 0); });
  return Object.entries(sums).map(([c, v]) => formatMoney(v, c)).join(' · ') || formatMoney(0, fallback);
}

export default function PurchasesPage() {
  const { user, canManage } = useSession();
  const toast = useToast();
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(user.branch_id);
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // 'new' | 'opening' | {pay}
  const branch = branches.find((b) => b.id === branchId) || null;

  useEffect(() => {
    supabase.from('branches').select('id,name,code,base_currency,allowed_currencies,usd_to_slsh_rate,gbp_to_usd_rate,is_active').eq('business_id', user.business_id).eq('is_active', true).order('name')
      .then(must).then((b) => { setBranches(b || []); if (!(b || []).some((x) => x.id === branchId)) setBranchId(b?.[0]?.id); }).catch((e) => toast(e.message, 'error'));
  }, [user.business_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (offset = 0) => {
    if (!branchId) return;
    setLoading(true);
    try {
      const [prods, page] = await Promise.all([
        offset ? Promise.resolve(null) : loadBranchProducts(user, branchId),
        supabase.from('purchases').select('*').eq('business_id', user.business_id).eq('branch_id', branchId).order('purchase_date', { ascending: false }).order('created_at', { ascending: false }).range(offset, offset + PAGE - 1).then(must),
      ]);
      if (prods) setProducts(prods);
      setRows((r) => (offset ? [...r, ...(page || [])] : page || [])); setHasMore((page || []).length === PAGE);
    } catch (e) { toast(e.message || 'Purchases could not load for the selected branch.', 'error'); }
    finally { setLoading(false); }
  }, [user, branchId, toast]);
  useEffect(() => { load(); }, [load]);

  const filtered = rows.filter((x) => `${x.supplier_name || ''} ${x.purchase_number || ''}`.toLowerCase().includes(q.toLowerCase()));
  const actual = rows.filter((x) => !x.is_opening_stock);
  const suppliers = useMemo(() => { const s = {}; actual.forEach((x) => { const k = `${x.supplier_name || 'Unknown'}|${x.currency || 'USD'}`; s[k] ||= { name: x.supplier_name || 'Unknown', currency: x.currency || 'USD', total: 0, paid: 0 }; s[k].total += Number(x.total_amount || 0); s[k].paid += Number(x.paid_amount || 0); }); return Object.values(s); }, [actual]);
  const fb = branch?.base_currency || 'USD';
  const done = () => { setModal(null); load(); };

  return (
    <section id="tab-purchases" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold"><i className="fa-solid fa-truck-ramp-box text-gold-500"></i> Purchases</h2>
          <select id="purchase-branch-select" value={branchId || ''} disabled={!canManage || branches.length < 2} onChange={(e) => setBranchId(e.target.value)} className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-xs">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          {branch && <span id="purchase-branch-currency-hint" className="text-[10px] text-slate-500">Default: {branch.base_currency} · Allowed: {allowedCurrencies(branch).join(' / ')}</span>}
        </div>
        <div className="flex gap-2">
          <button onClick={() => load()} className="bg-white/5 font-bold px-3 py-2 rounded-xl text-xs"><i className="fa-solid fa-rotate"></i></button>
          {canManage && <button onClick={() => setModal('opening')} disabled={!branch} className="bg-white/5 border border-gold-400/30 text-gold-300 font-bold px-3 py-2 rounded-xl text-xs">Opening Stock</button>}
          {canManage && <button onClick={() => setModal('new')} disabled={!branch} className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-xs"><i className="fa-solid fa-plus mr-1"></i> New Purchase</button>}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><div className="text-slate-400">Total purchases</div><div id="purchase-total-card" className="text-lg font-black text-gold-300 mt-1">{groupMoney(actual, 'total_amount', fb)}</div></div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><div className="text-slate-400">Paid</div><div id="purchase-paid-card" className="text-lg font-black text-emerald-400 mt-1">{groupMoney(actual, 'paid_amount', fb)}</div></div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><div className="text-slate-400">Balance due</div><div id="purchase-balance-card" className="text-lg font-black text-rose-400 mt-1">{groupMoney(actual.map((x) => ({ ...x, balance: Number(x.total_amount || 0) - Number(x.paid_amount || 0) })), 'balance', fb)}</div></div>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <div className="p-3 border-b border-white/5"><input id="purchase-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search supplier or purchase #" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs w-64" /></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead className="bg-dark-850 text-slate-400 uppercase font-semibold"><tr><th className="p-3">Date</th><th className="p-3">Purchase #</th><th className="p-3">Supplier</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Balance</th><th className="p-3">Status</th></tr></thead>
          <tbody id="purchases-tbody" className="text-slate-300">
            {loading && !rows.length && <tr><td colSpan="7" className="p-4 text-center text-slate-400"><i className="fa-solid fa-spinner fa-spin"></i></td></tr>}
            {!loading && !filtered.length && <tr><td colSpan="7" className="p-4 text-center text-slate-500">No purchases found for this branch.</td></tr>}
            {filtered.map((x) => { const c = x.currency || 'USD'; const bal = x.is_opening_stock ? 0 : Number(x.total_amount || 0) - Number(x.paid_amount || 0); return (
              <tr key={x.id} className="border-b border-white/5"><td className="p-3">{x.purchase_date}</td><td className="p-3 font-mono">{x.purchase_number}</td><td className="p-3">{x.supplier_name}</td><td className="p-3 text-right">{formatMoney(x.total_amount, c)}</td><td className="p-3 text-right text-emerald-400">{formatMoney(x.paid_amount, c)}</td><td className="p-3 text-right text-rose-400">{formatMoney(bal, c)}</td>
                <td className="p-3">{x.is_opening_stock ? 'Opening Stock' : Number(x.paid_amount || 0) >= Number(x.total_amount || 0) ? 'PAID' : Number(x.paid_amount || 0) > 0 ? 'PARTIAL' : 'UNPAID'}{!x.is_opening_stock && bal > 0 && canManage && <button onClick={() => setModal({ pay: x })} className="ml-2 text-gold-400 underline">Pay</button>}</td></tr>
            ); })}
            {hasMore && <tr><td colSpan="7" className="p-3 text-center"><button onClick={() => load(rows.length)} className="px-4 py-2 rounded-lg bg-white/10 text-sm">Load 100 more purchases</button></td></tr>}
          </tbody>
        </table></div>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden">
        <h3 className="p-3 text-xs font-bold text-slate-300 border-b border-white/5">Supplier balances</h3>
        <table className="w-full text-xs"><thead className="text-slate-400"><tr><th className="p-3 text-left">Supplier</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Balance</th></tr></thead>
          <tbody id="purchase-suppliers-tbody">{suppliers.map((v) => <tr key={`${v.name}|${v.currency}`} className="border-b border-white/5"><td className="p-3">{v.name}</td><td className="p-3 text-right">{formatMoney(v.total, v.currency)}</td><td className="p-3 text-right text-emerald-400">{formatMoney(v.paid, v.currency)}</td><td className="p-3 text-right text-rose-400">{formatMoney(v.total - v.paid, v.currency)}</td></tr>)}
            {!suppliers.length && <tr><td colSpan="4" className="p-4 text-center text-slate-500">No suppliers yet.</td></tr>}</tbody></table>
      </div>
      {modal === 'new' && branch && <PurchaseModal branch={branch} products={products} onClose={() => setModal(null)} onSaved={done} />}
      {modal === 'opening' && branch && <OpeningStockModal branch={branch} products={products} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.pay && branch && <PurchasePayModal branch={branch} purchase={modal.pay} onClose={() => setModal(null)} onSaved={done} />}
    </section>
  );
}
