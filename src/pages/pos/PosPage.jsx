// POS / Sales — full React. Catalog, shared branch shift, cart, checkout, debt sales, quotations and receipts.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { allowedCurrencies, CURRENCY_NAMES, currencySymbol, defaultCurrency, discountLabel, formatMoney, fxFactor, rateToUSD } from '../../lib/money';
import { useCart, useCatalog, useProductImage } from './usePosData';
import { DebtConfirmModal, PaymentModal, ProductDetailModal, ReceiptModal, ShiftModal, VariantPickerModal } from './PosModals';

function ProductCard({ p, currency, factor, onOpen, onAdd }) {
  const img = useProductImage(p);
  const out = Number(p.stock || 0) <= 0;
  const stockColor = p.stock > 5 ? 'bg-emerald-500 text-black' : p.stock > 0 ? 'bg-amber-500 text-black' : 'bg-rose-500 text-white';
  return (
    <div className={`product-card bg-dark-900 border border-white/10 rounded-2xl p-2 cursor-pointer flex flex-col justify-between relative overflow-hidden group shadow-md ${out ? 'opacity-60' : ''}`} onClick={() => onOpen(p)}>
      {out && <div className="absolute inset-0 bg-black/75 flex items-center justify-center rounded-xl z-10"><span className="bg-rose-600 text-white font-extrabold px-2 py-1 rounded text-[9px]">OUT</span></div>}
      <span className={`absolute top-1.5 right-1.5 ${stockColor} text-[9px] px-1.5 py-0.5 rounded-full font-black z-20 shadow`}>Stock: {Number(p.stock || 0)}</span>
      {p.discountIsActive && <span className="absolute top-1.5 left-1.5 z-20 glass-chip">{discountLabel(p.discountType, p.discountValue)}</span>}
      <div>
        <div className="aspect-square w-full rounded-xl overflow-hidden bg-dark-950 mb-1.5 relative border border-white/5">
          <img src={img} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy" alt={p.name} />
        </div>
        <h4 className="font-bold text-[11px] text-white line-clamp-1">{p.name}</h4>
        <p className="text-[9px] text-slate-400 mt-0.5">Size: <b className="text-slate-200">{p.size || 'N/A'}</b>{p.variants.length ? <> · <b className="text-gold-300">{p.variants.length} options</b></> : null}</p>
      </div>
      <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-white/5">
        {p.discountIsActive
          ? <div className="flex flex-col items-end leading-tight"><span className="discount-old-price">{formatMoney(p.regularPrice * factor, currency)}</span><span className="discount-new-price text-xs font-mono">{formatMoney(p.price * factor, currency)}</span></div>
          : <span className="text-emerald-400 font-black text-xs font-mono">{formatMoney(p.price * factor, currency)}</span>}
        <button type="button" onClick={(e) => { e.stopPropagation(); onAdd(p); }} className="w-7 h-7 bg-white/5 hover:bg-gold-500 hover:text-black rounded-lg flex items-center justify-center text-[10px] text-slate-300 transition shadow cursor-pointer" title="Add to Cart"><i className="fa-solid fa-cart-plus"></i></button>
      </div>
    </div>
  );
}

export default function PosPage() {
  const { user, branch, activeShift, setActiveShift, canManage } = useSession();
  const toast = useToast();
  const { products, setProducts, categories, loading, error, reload } = useCatalog(user);
  const { cart, setCart } = useCart(user);

  const currencies = allowedCurrencies(branch);
  const [currency, setCurrency] = useState(() => defaultCurrency(branch));
  const cur = currencies.includes(currency) ? currency : defaultCurrency(branch);
  const factor = fxFactor(branch, cur);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [discount, setDiscount] = useState('0');
  const [detail, setDetail] = useState(null);
  const [picker, setPicker] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const [debtOpen, setDebtOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openingShift, setOpeningShift] = useState(false);
  const [known, setKnown] = useState([]);

  // Saved customers (from recent sales) power name autocomplete + phone autofill.
  useEffect(() => {
    supabase.from('sales').select('customer_name,phone').eq('business_id', user.business_id).eq('branch_id', user.branch_id).neq('method', 'Quotation').order('created_at', { ascending: false }).limit(500)
      .then(({ data }) => {
        const m = new Map();
        (data || []).forEach((r) => { const n = String(r.customer_name || '').trim(); if (n && !/^walk-in/i.test(n) && !m.has(n.toLowerCase())) m.set(n.toLowerCase(), { name: n, phone: r.phone && r.phone !== '-' ? r.phone : '' }); });
        setKnown([...m.values()]);
      });
  }, [user.business_id, user.branch_id]);
  function setCustomerName(name) {
    const hit = known.find((k) => k.name.toLowerCase() === name.trim().toLowerCase());
    setCustomer((c) => ({ name, phone: hit?.phone && !c.phone ? hit.phone : c.phone }));
  }

  const chips = useMemo(() => ['All', ...new Set([...categories.map((c) => c.name), ...products.map((p) => p.category)].filter(Boolean))], [categories, products]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => (category === 'All' || String(p.category).toLowerCase() === category.toLowerCase())
      && (!q || [p.name, p.size, p.color, p.id, p.barcode, p.sku].some((v) => String(v || '').toLowerCase().includes(q))));
  }, [products, query, category]);

  const subtotal = cart.reduce((s, i) => s + Number(i.price || 0) * factor * Number(i.qty || 1), 0);
  const disc = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, subtotal - disc);
  const itemCount = cart.reduce((s, i) => s + Number(i.qty || 0), 0);

  // ------------------------------------------------------------ shift
  async function openShift() {
    setOpeningShift(true);
    try {
      const existing = must(await supabase.from('active_shifts').select('*').eq('business_id', user.business_id).eq('branch_id', user.branch_id).maybeSingle());
      if (existing) {
        setActiveShift({ shiftType: existing.shift_type || 'Daily', employeeId: existing.employee_id, employeeName: existing.employee_name, openedAt: existing.opened_at, shiftId: existing.id });
        toast(`Shared shift is already open by ${existing.employee_name || 'staff'}. You can work in this shift.`, 'success');
        return;
      }
      const row = must(await supabase.from('active_shifts').insert([{ business_id: user.business_id, branch_id: user.branch_id, employee_id: user.id, employee_name: user.fullName, shift_type: 'Daily', opened_at: new Date().toISOString() }]).select('*').single());
      setActiveShift({ shiftType: row.shift_type, employeeId: row.employee_id, employeeName: row.employee_name, openedAt: row.opened_at, shiftId: row.id });
      toast('Daily shared shift opened successfully!', 'success'); playBeep('success');
    } catch (e) { toast(`Shift was NOT saved: ${e.message}`, 'error'); }
    finally { setOpeningShift(false); }
  }

  // ------------------------------------------------------------ cart
  function addItem(p, v = null) {
    if (!activeShift) { toast('Please open Daily Register / Shift first!', 'error'); return; }
    if (!v && p.variants.length > 1) { setDetail(null); setPicker(p); return; }
    if (!v && p.variants.length === 1) v = p.variants[0];
    const stock = Number(v ? v.stock : p.stock) || 0;
    if (stock <= 0) { toast(v ? `${v.variant_name} is out of stock.` : 'Item is out of stock!', 'error'); return; }
    const key = (x) => String(x.id) === String(p.id) && String(x.variantId || '') === String(v?.id || '');
    const existing = cart.find(key);
    if (existing && Number(existing.qty) >= stock) { toast(v ? `Max stock reached for ${v.variant_name}.` : 'Max stock reached!', 'error'); return; }
    setCart((list) => existing
      ? list.map((x) => (key(x) ? { ...x, qty: Number(x.qty) + 1 } : x))
      : [...list, { id: p.id, name: p.name, type: p.type, price: p.price, regularPrice: p.regularPrice ?? p.price, discountType: p.discountType || null, discountValue: Number(p.discountValue || 0), discountIsActive: p.discountIsActive === true, minPrice: p.minPrice, costPrice: p.costPrice, qty: 1, stock, variantId: v?.id || null, variantName: v?.variant_name || null }]);
    setDetail(null); setPicker(null);
    playBeep('success');
    if (v) toast(`${p.name} · ${v.variant_name} added to cart.`, 'success');
  }
  function setQty(index, value) {
    setCart((list) => list.map((x, i) => {
      if (i !== index) return x;
      let q = Math.floor(Number(value)); if (!Number.isFinite(q) || q < 1) q = 1;
      const st = Number(x.stock); if (Number.isFinite(st) && st > 0 && q > st) { q = st; toast(`Maximum available stock is ${st}`, 'error'); }
      return { ...x, qty: q };
    }));
  }
  function setPrice(index, value) {
    const n = Number(value); if (!Number.isFinite(n) || n < 0) return;
    setCart((list) => list.map((x, i) => (i === index ? { ...x, price: n / factor, discountIsActive: x.discountIsActive === true && Number(x.regularPrice || 0) > n / factor } : x)));
  }
  const removeItem = (index) => setCart((list) => list.filter((_, i) => i !== index));
  function clearCart() { setCart([]); setDiscount('0'); }

  function priceProblem() {
    for (const item of cart) {
      const p = products.find((x) => String(x.id) === String(item.id));
      const min = p?.minPrice ?? item.minPrice;
      if (min !== null && min !== undefined && !(item.discountIsActive === true || p?.discountIsActive === true) && Number(item.price || 0) < Number(min) - 0.000001) {
        return `Price for ${item.name} is below its minimum USD price ${formatMoney(min, 'USD')}.`;
      }
    }
    return null;
  }

  function startCheckout(type) {
    if (!cart.length) { toast('Cart is empty.', 'error'); return; }
    const problem = priceProblem(); if (problem) { toast(problem, 'error'); return; }
    if (type === 'Quotation') {
      const items = cart.map((i) => ({ ...i, price: i.price * factor, regularPrice: Number(i.regularPrice ?? i.price) * factor }));
      setReceipt({ docType: 'Quotation', sale: { id: `QUOT-${Date.now()}`, customerName: customer.name.trim() || 'Walk-in', phone: customer.phone.trim() || '-', items, total, discount: disc, method: 'Quotation', date: new Date().toLocaleString(), currency: cur, exchangeRateToUsd: rateToUSD(branch, cur), totalUsd: total * rateToUSD(branch, cur), soldByName: user.fullName } });
      return;
    }
    if (!activeShift) { toast('Open daily register first!', 'error'); return; }
    if (type === 'Debt') {
      if (!customer.name.trim()) { toast('Enter customer name before creating debt.', 'error'); return; }
      setDebtOpen(true); return;
    }
    setPayOpen(true);
  }

  async function persistSale(method, paymentRows) {
    if (busy) return null;
    setBusy(true);
    try {
      const saleId = crypto.randomUUID();
      const items = cart.map((i) => ({ id: i.id, qty: Number(i.qty || 1), price: Number(i.price || 0) * factor, variant_id: i.variantId || null, variant_name: i.variantName || null }));
      const rate = rateToUSD(branch, cur);
      const date = new Date().toLocaleString();
      await rpc('process_sale_checkout_for_branch', {
        p_sale_id: saleId, p_branch_id: user.branch_id, p_currency: cur, p_customer_name: customer.name.trim() || 'Walk-in', p_phone: customer.phone.trim() || '-',
        p_discount: disc, p_method: method, p_date: date, p_payment_rows: paymentRows,
        p_shift_type: activeShift.shiftType || 'Daily', p_shift_employee_id: user.id, p_shift_employee_name: user.fullName || user.email,
        p_shift_opened_at: activeShift.openedAt || new Date().toISOString(), p_items: items,
      });
      const meta = must(await supabase.from('sales').select('invoice_number').eq('id', saleId).single());
      const sale = { id: saleId, invoiceNumber: meta?.invoice_number || saleId, customerName: customer.name.trim() || 'Walk-in', phone: customer.phone.trim() || '-', items: cart.map((i) => ({ ...i, price: i.price * factor, regularPrice: Number(i.regularPrice ?? i.price) * factor })), total, discount: disc, method, currency: cur, exchangeRateToUsd: rate, totalUsd: total * rate, paymentRows, date, soldByName: user.fullName || user.email };
      // Mirror the stock change locally so the catalog is right without a full reload.
      setProducts((list) => list.map((p) => {
        const lines = cart.filter((c) => String(c.id) === String(p.id)); if (!lines.length) return p;
        const variants = p.variants.map((v) => ({ ...v, stock: Math.max(0, v.stock - lines.filter((l) => l.variantId === v.id).reduce((s, l) => s + Number(l.qty), 0)) }));
        const simpleSold = lines.filter((l) => !l.variantId).reduce((s, l) => s + Number(l.qty), 0);
        return { ...p, variants, stock: variants.length ? variants.reduce((s, v) => s + v.stock, 0) : Math.max(0, p.stock - simpleSold) };
      }));
      clearCart(); setCustomer({ name: '', phone: '' });
      setPayOpen(false); setDebtOpen(false);
      setReceipt({ docType: method === 'Debt' ? 'Debt' : 'Receipt', sale });
      toast(`Sale saved in ${cur}. USD equivalent: ${formatMoney(total * rate, 'USD')}.`, 'success'); playBeep('sale');
      return sale;
    } catch (e) {
      toast(e.message || 'Checkout failed.', 'error');
      throw e;
    } finally { setBusy(false); }
  }

  return (
    <section id="tab-pos" className="tab-content animate-fade">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="bg-dark-900 p-3.5 rounded-3xl border border-white/5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="relative flex-1 max-w-sm">
              <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-400 text-xs"></i>
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Raadi shaadh, suudh, kabo, size, ID..." className="w-full bg-dark-950 border border-white/10 rounded-2xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500 transition placeholder:text-slate-500" />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {chips.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} className={`px-3 py-1.5 rounded-xl text-[10px] font-bold whitespace-nowrap border transition ${category === c ? 'bg-gold-500 text-black border-gold-500' : 'bg-dark-950 text-slate-300 border-white/10 hover:border-gold-500/40'}`}>{c}</button>
              ))}
            </div>
          </div>
          <div className="overflow-y-auto max-h-[calc(100vh-230px)] pr-1">
            {loading ? <div className="text-center py-10 text-slate-500 text-xs"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading products…</div>
              : error ? <div className="text-center py-10 text-rose-400 text-xs">{error} <button className="underline ml-2" onClick={reload}>Retry</button></div>
                : !filtered.length ? <div className="text-center py-10 text-slate-500">No items found.</div>
                  : <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5">
                    {filtered.map((p) => <ProductCard key={p.id} p={p} currency={cur} factor={factor} onOpen={setDetail} onAdd={(x) => addItem(x)} />)}
                  </div>}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-3 min-h-0">
          <div className="bg-dark-900 rounded-2xl border border-gold-500/25 px-3.5 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-calendar-check text-gold-400"></i>
                  <h3 className="font-bold text-xs text-white">Daily Shift</h3>
                  <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${activeShift ? 'bg-gold-500/20 text-gold-400' : 'bg-rose-500/20 text-rose-400'}`}>{activeShift ? `${activeShift.shiftType} Active` : 'No Shift'}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-300">
                  {activeShift ? <span>Opened by <b className="text-gold-300">{activeShift.employeeName || 'staff'}</b> · {new Date(activeShift.openedAt).toLocaleString()}</span> : <span className="text-slate-400">Register is not open</span>}
                </div>
              </div>
              <div className="shrink-0 flex gap-2">
                {activeShift
                  ? <button type="button" onClick={() => setShiftOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl text-[10px] whitespace-nowrap"><i className="fa-solid fa-chart-column mr-1"></i> Shift Details</button>
                  : <button type="button" disabled={openingShift} onClick={openShift} className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-[10px] whitespace-nowrap"><i className={`fa-solid ${openingShift ? 'fa-spinner fa-spin' : 'fa-play'} mr-1`}></i> Open Shift</button>}
              </div>
            </div>
          </div>

          <div className="bg-dark-900 rounded-3xl border border-white/10 flex flex-col shadow-2xl overflow-hidden lg:sticky lg:top-3 lg:h-[calc(100vh-225px)] lg:min-h-[480px]">
            <div className="p-3.5 bg-dark-850 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center font-bold text-xs"><i className="fa-solid fa-cart-shopping"></i></div>
                <div><h2 className="font-bold text-xs">Sales Cart</h2><p className="text-[9px] text-slate-400">{itemCount} items</p></div>
              </div>
              <div className="flex items-center gap-2">
                <select value={cur} onChange={(e) => setCurrency(e.target.value)} className="max-w-[100px] bg-dark-950 border border-gold-500/30 rounded-lg px-2 py-1.5 text-[10px] text-gold-300 font-bold">
                  {currencies.map((c) => <option key={c} value={c}>{c} · {CURRENCY_NAMES[c] || c}</option>)}
                </select>
                <button onClick={clearCart} className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded-lg cursor-pointer"><i className="fa-solid fa-trash-can mr-1"></i> Clear</button>
              </div>
            </div>
            <div className="p-3 bg-dark-950/60 border-b border-white/5 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" list="shida-customer-options" value={customer.name} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name" className="bg-dark-850 border border-white/10 rounded-xl px-3 py-2" />
                <datalist id="shida-customer-options">{known.map((k) => <option key={k.name} value={k.name} label={k.phone || 'Saved customer'} />)}</datalist>
                <input type="text" value={customer.phone} onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))} placeholder="Phone Number" className="bg-dark-850 border border-white/10 rounded-xl px-3 py-2" />
              </div>
            </div>
            <div className="overflow-y-auto p-3 space-y-2 flex-1 min-h-[130px] lg:min-h-0 max-h-[42vh] lg:max-h-none">
              {!cart.length && <div className="text-center text-slate-500 text-[11px] py-6">Cart is empty</div>}
              {cart.map((item, index) => {
                const unit = Number(item.price || 0) * factor; const regular = Number(item.regularPrice ?? item.price ?? 0) * factor; const qty = Number(item.qty || 1);
                return (
                  <div key={`${item.id}-${item.variantId || 's'}`} className="cart-line-item flex flex-col gap-1.5 text-xs bg-dark-950 p-2.5 rounded-xl border border-white/5 animate-fade">
                    <div className="flex justify-between items-center"><span className="font-bold">{item.name}</span><button type="button" onClick={() => removeItem(index)} className="text-rose-400 hover:text-rose-300 cursor-pointer"><i className="fa-solid fa-xmark"></i></button></div>
                    {item.variantName && <div className="text-[10px] text-gold-300">Option: {item.variantName}</div>}
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <div className="rounded-xl border border-white/10 bg-slate-900/70 p-2.5">
                        <label className="block text-[9px] tracking-wider font-extrabold text-slate-400 mb-2">QUANTITY</label>
                        <div className="flex items-center justify-between gap-1">
                          <button type="button" onClick={() => setQty(index, qty - 1)} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/20 text-white font-black text-lg transition">−</button>
                          <input type="number" min="1" step="1" value={qty} onChange={(e) => setQty(index, e.target.value)} className="w-full min-w-0 h-8 rounded-lg bg-slate-950 border border-white/15 text-center text-white font-extrabold text-sm outline-none focus:border-amber-300" />
                          <button type="button" onClick={() => setQty(index, qty + 1)} className="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-lg transition">+</button>
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-2.5">
                        <label className="block text-[9px] tracking-wider font-extrabold text-amber-200/80 mb-2">UNIT PRICE · {cur}</label>
                        <div className="flex items-center gap-1 rounded-lg bg-slate-950 border border-amber-300/30 px-2 h-8 focus-within:border-amber-300">
                          <span className="text-amber-300 text-xs font-bold">{currencySymbol(cur)}</span>
                          <input key={`${cur}-${item.price}`} type="number" step="any" min="0" defaultValue={unit.toFixed(2)} onBlur={(e) => setPrice(index, e.target.value)} className="w-full min-w-0 bg-transparent text-amber-200 font-extrabold text-right font-mono text-sm outline-none" />
                        </div>
                        <div className="text-[9px] text-slate-400 mt-1">Tap to change price</div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400"><span>Applied unit price:</span>
                      <span>{item.discountIsActive && regular > unit ? <><span className="discount-old-price mr-1">{formatMoney(regular, cur)}</span><span className="discount-new-price">{formatMoney(unit, cur)}</span><span className="glass-chip ml-1">{discountLabel(item.discountType, item.discountValue)}</span></> : <span className="text-gold-400 font-bold">{formatMoney(unit, cur)}</span>}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] pt-2 border-t border-white/10 text-slate-300"><span>ITEM TOTAL · {qty} × {formatMoney(unit, cur)}</span><span className="text-amber-200 font-black font-mono text-sm">{formatMoney(unit * qty, cur)}</span></div>
                  </div>
                );
              })}
            </div>
            <div className="p-3 bg-dark-850 border-t border-gold-500/20 space-y-2.5 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,.18)]">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-400"><span>Subtotal:</span><span className="font-semibold font-mono">{formatMoney(subtotal, cur)}</span></div>
                <div className="flex justify-between items-center text-slate-400"><span>Discount ({cur}):</span>
                  <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} min="0" step="any" className="w-20 bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-right text-xs text-gold-400 font-bold font-mono" />
                </div>
                <div className="flex justify-between items-center text-sm font-bold pt-1.5 border-t border-white/10"><span>Total:</span><span className="text-xl gold-text font-black font-mono">{formatMoney(total, cur)}</span></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1 w-full">
                <button onClick={() => startCheckout('Receipt')} className="bg-gold-600 hover:bg-gold-700 text-black font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5"><i className="fa-solid fa-receipt mb-0.5"></i> Receipt</button>
                <button onClick={() => startCheckout('Debt')} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5"><i className="fa-solid fa-file-invoice mb-0.5"></i> Invoice</button>
                <button onClick={() => startCheckout('Quotation')} className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5"><i className="fa-solid fa-file-lines mb-0.5"></i> Quotation</button>
                <button onClick={() => startCheckout('Debt')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5"><i className="fa-solid fa-hand-holding-dollar mb-0.5"></i> Debt</button>
                <button onClick={clearCart} className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5"><i className="fa-solid fa-circle-xmark mb-0.5"></i> Clear</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {detail && <ProductDetailModal product={detail} currency={cur} factor={factor} onClose={() => setDetail(null)} onAdd={() => addItem(detail)} />}
      {picker && <VariantPickerModal product={picker} onClose={() => setPicker(null)} onPick={(v) => addItem(picker, v)} />}
      {payOpen && <PaymentModal branch={branch} currency={cur} total={total} busy={busy} onClose={() => setPayOpen(false)} onConfirm={(rows) => persistSale('Receipt', rows)} />}
      {debtOpen && <DebtConfirmModal customer={customer.name} total={formatMoney(total, cur)} busy={busy} onClose={() => setDebtOpen(false)} onConfirm={() => persistSale('Debt', []).catch(() => {})} />}
      {receipt && <ReceiptModal docType={receipt.docType} sale={receipt.sale} businessId={user.business_id} autoPrint={receipt.docType === 'Quotation'} onClose={() => setReceipt(null)} />}
      {shiftOpen && activeShift && <ShiftModal user={user} branch={branch} shift={activeShift} canClose={canManage} onClose={() => setShiftOpen(false)} onClosed={() => { setShiftOpen(false); setActiveShift(null); }} />}
    </section>
  );
}
