// Modals used by the POS page. Same classes/ids as the original markup so the design and print CSS are unchanged.
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { currencySymbol, discountLabel, formatMoney, paymentMethods, rateToUSD } from '../../lib/money';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { useProductImage } from './usePosData';
import { closeShift, loadShiftReport } from './shiftReport';
import { saleMessage, useWhatsApp } from '../../lib/whatsapp';

function Overlay({ id, onClose, children, z = 'z-50' }) {
  useEffect(() => {
    document.body.classList.add('overflow-hidden');
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.classList.remove('overflow-hidden'); window.removeEventListener('keydown', onKey); };
  }, [onClose]);
  return (
    <div id={id} className={`fixed inset-0 ${z} bg-black/85 backdrop-blur-sm flex items-center justify-center p-4`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- product detail
export function ProductDetailModal({ product: p, currency, factor, onClose, onAdd }) {
  const img = useProductImage(p);
  return (
    <Overlay id="product-detail-modal" onClose={onClose}>
      <div className="bg-dark-900 border border-white/10 text-white max-w-md w-full rounded-3xl p-5 shadow-2xl relative animate-fade space-y-4">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button>
        <div className="aspect-square w-full max-h-72 rounded-2xl overflow-hidden bg-dark-950 border border-white/5"><img src={img} alt={p.name} className="w-full h-full object-contain" /></div>
        <div>
          <h3 className="font-extrabold text-lg text-gold-400">{p.name}</h3>
          <p className="text-[11px] text-slate-400 mt-1">{p.category || 'General'} · Size: <b className="text-slate-200">{p.size || 'N/A'}</b>{p.color ? <> · Color: <b className="text-slate-200">{p.color}</b></> : null}</p>
          {p.barcode && <p className="text-[10px] text-slate-500 font-mono mt-1">Barcode: {p.barcode}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-dark-950 rounded-xl p-3 border border-white/5"><div className="text-[10px] text-slate-400">Price</div>
            {p.discountIsActive
              ? <div><span className="discount-old-price mr-1">{formatMoney(p.regularPrice * factor, currency)}</span><span className="discount-new-price font-mono">{formatMoney(p.price * factor, currency)}</span> <span className="glass-chip">{discountLabel(p.discountType, p.discountValue)}</span></div>
              : <div className="text-emerald-400 font-black font-mono text-sm">{formatMoney(p.price * factor, currency)}</div>}
          </div>
          <div className="bg-dark-950 rounded-xl p-3 border border-white/5"><div className="text-[10px] text-slate-400">In stock</div><div className="font-black text-sm">{Number(p.stock || 0)}</div></div>
        </div>
        {p.variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{p.variants.map((v) => <span key={v.id} className={`px-2 py-1 rounded-lg text-[10px] border ${v.stock > 0 ? 'border-gold-500/30 text-gold-300' : 'border-white/10 text-slate-500 line-through'}`}>{v.variant_name} · {v.stock}</span>)}</div>
        )}
        {p.description && <p className="text-[11px] text-slate-300 whitespace-pre-line">{p.description}</p>}
        <button onClick={onAdd} disabled={Number(p.stock || 0) <= 0} className="w-full gold-gradient text-black font-extrabold py-3 rounded-xl text-xs disabled:opacity-50"><i className="fa-solid fa-cart-plus mr-1"></i> Add to Cart</button>
      </div>
    </Overlay>
  );
}

// ---------------------------------------------------------------- variant picker
export function VariantPickerModal({ product, onClose, onPick }) {
  return (
    <Overlay id="product-variant-picker-modal" onClose={onClose}>
      <div className="bg-dark-900 border border-white/10 text-white max-w-md w-full rounded-3xl p-5 shadow-2xl animate-fade space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div><h3 className="font-extrabold text-base text-gold-400">Select option</h3><p className="text-[10px] text-slate-400">{product.name}</p></div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto">
          {product.variants.map((v) => (
            <button key={v.id} type="button" disabled={v.stock <= 0} onClick={() => onPick(v)} className="text-left bg-dark-950 border border-white/10 hover:border-gold-500 rounded-xl p-3 disabled:opacity-40 disabled:cursor-not-allowed transition">
              <div className="font-bold text-xs">{v.variant_name}</div>
              <div className={`text-[10px] mt-1 ${v.stock > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{v.stock > 0 ? `${v.stock} in stock` : 'Out of stock'}</div>
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

// ---------------------------------------------------------------- payment
export function PaymentModal({ branch, currency, total, busy, onClose, onConfirm }) {
  const methods = useMemo(() => paymentMethods(branch), [branch]);
  const [values, setValues] = useState({});
  const [err, setErr] = useState('');
  const totalUsd = total * rateToUSD(branch, currency);
  const rows = Object.entries(values).map(([k, v]) => { const [method, cur] = k.split('|'); return { method, currency: cur, amount: Number(v) || 0 }; }).filter((r) => r.amount > 0);
  const enteredUsd = rows.reduce((s, r) => s + r.amount * rateToUSD(branch, r.currency), 0);
  const remainingUsd = totalUsd - enteredUsd;
  const key = (m, c) => `${m}|${c}`;

  function fill(m, c) {
    const others = rows.filter((r) => key(r.method, r.currency) !== key(m, c)).reduce((s, r) => s + r.amount * rateToUSD(branch, r.currency), 0);
    const need = Math.max(0, totalUsd - others) / rateToUSD(branch, c);
    setValues((v) => ({ ...v, [key(m, c)]: c === 'SLSH' ? String(Math.round(need)) : need.toFixed(2) }));
  }
  async function confirm() {
    setErr('');
    if (!rows.length) { setErr('Enter the payment amount before saving.'); return; }
    if (Math.abs(enteredUsd - totalUsd) > 0.02) { setErr(`Payment total does not match. Expected USD equivalent ${formatMoney(totalUsd, 'USD')}, entered ${formatMoney(enteredUsd, 'USD')}.`); playBeep('error'); return; }
    try { await onConfirm(rows); } catch (e) { setErr(e.message || 'Checkout failed.'); playBeep('error'); }
  }

  return (
    <Overlay id="cashtype-modal" onClose={busy ? undefined : onClose}>
      <div className="bg-dark-900 border border-white/10 text-white max-w-lg w-full rounded-3xl p-6 shadow-2xl relative space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div><h3 className="font-extrabold text-base text-gold-400">Receipt Payment</h3><p className="text-[10px] text-slate-400">Total: {formatMoney(total, currency)}{currency !== 'USD' ? ` · USD eq. ${formatMoney(totalUsd, 'USD')}` : ''}</p></div>
          <button onClick={onClose} disabled={busy} className="text-slate-400 hover:text-white cursor-pointer"><i className="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div id="branch-payment-fields" className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {methods.map((m) => (
            <div key={m.method} className="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-2">
              <div className="font-bold text-gold-400 flex items-center gap-2"><i className={`fa-solid ${m.icon}`}></i><span>{m.title}</span></div>
              {m.currencies.map((c) => (
                <div key={c}>
                  <label className="flex justify-between text-[10px] text-slate-400 mb-0.5"><span>{c} ({currencySymbol(c)})</span><button type="button" onClick={() => fill(m.method, c)} className="text-gold-400 hover:underline">Fill</button></label>
                  <input type="number" step="any" min="0" data-pay-method={m.method} data-pay-currency={c} value={values[key(m.method, c)] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [key(m.method, c)]: e.target.value }))} className="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs bg-dark-950 rounded-xl px-3 py-2 border border-white/5">
          <span className="text-slate-400">Entered: <b className="text-white font-mono">{formatMoney(enteredUsd, 'USD')}</b></span>
          <span className={Math.abs(remainingUsd) <= 0.02 ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>{Math.abs(remainingUsd) <= 0.02 ? 'Balanced ✓' : remainingUsd > 0 ? `Remaining ${formatMoney(remainingUsd, 'USD')}` : `Over by ${formatMoney(-remainingUsd, 'USD')}`}</span>
        </div>
        {err && <p id="cashtype-error-msg" className="text-rose-400 text-[11px] font-bold">{err}</p>}
        <button id="checkout-confirm-btn" type="button" onClick={confirm} disabled={busy} className="w-full gold-gradient text-black font-extrabold py-3 rounded-xl text-xs disabled:opacity-60">
          {busy ? <><i className="fa-solid fa-spinner fa-spin mr-1"></i> Saving...</> : 'Save & Print'}
        </button>
      </div>
    </Overlay>
  );
}

// ---------------------------------------------------------------- debt confirm
export function DebtConfirmModal({ customer, total, busy, onClose, onConfirm }) {
  return (
    <Overlay id="debt-confirm-modal" onClose={busy ? undefined : onClose} z="z-[60]">
      <div className="bg-dark-900 border border-purple-500/30 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl animate-fade space-y-4 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-500/15 text-purple-300 flex items-center justify-center text-2xl"><i className="fa-solid fa-hand-holding-dollar"></i></div>
        <div><h3 className="font-extrabold text-base">Confirm Debt Sale</h3><p className="text-[11px] text-slate-400 mt-1">This sale will be recorded as debt for the customer below.</p></div>
        <div className="bg-dark-950 rounded-2xl p-3 border border-white/5 text-xs space-y-1">
          <div className="flex justify-between"><span className="text-slate-400">Customer:</span><b id="debt-confirm-customer">{customer || 'Walk-in Customer'}</b></div>
          <div className="flex justify-between"><span className="text-slate-400">Total:</span><b id="debt-confirm-total" className="text-purple-300 font-mono">{total}</b></div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} disabled={busy} className="flex-1 bg-white/5 hover:bg-white/10 font-bold py-2.5 rounded-xl text-xs">Cancel</button>
          <button onClick={onConfirm} disabled={busy} className="flex-1 bg-purple-600 hover:bg-purple-700 font-bold py-2.5 rounded-xl text-xs disabled:opacity-60">{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Confirm Debt'}</button>
        </div>
      </div>
    </Overlay>
  );
}

// ---------------------------------------------------------------- receipt
function useBusinessLogo(businessId) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!businessId) return undefined;
    let alive = true;
    supabase.from('business_branding').select('logo_path').eq('business_id', businessId).maybeSingle().then(({ data }) => {
      if (!alive || !data?.logo_path) return;
      setUrl(supabase.storage.from('brand-assets').getPublicUrl(data.logo_path).data?.publicUrl || '');
    });
    return () => { alive = false; };
  }, [businessId]);
  return url;
}

export function ReceiptModal({ docType, sale, businessId, autoPrint = false, onClose }) {
  const logo = useBusinessLogo(businessId);
  const c = sale.currency || 'USD';
  const subtotal = (sale.items || []).reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
  const isDebt = docType === 'Debt' || docType === 'Invoice';
  const paid = docType === 'Quotation' || isDebt ? 0 : Number(sale.total || 0);
  const toast = useToast();
  useEffect(() => { if (autoPrint) { const t = setTimeout(() => window.print(), 300); return () => clearTimeout(t); } return undefined; }, [autoPrint]);
  const wa = useWhatsApp();
  const copyId = () => navigator.clipboard?.writeText(String(sale.invoiceNumber || sale.id)).then(() => toast('Receipt number copied.', 'success')).catch(() => {});

  return (
    <Overlay id="receipt-modal" onClose={onClose}>
      <div className="bg-white text-slate-900 max-w-sm w-full rounded-3xl p-6 shadow-2xl relative" id="receipt-modal-content">
        <div className="text-center pb-3 border-b border-dashed border-slate-300 space-y-1">
          {logo && <img src={logo} alt="logo" className="mx-auto mb-2 h-16 max-w-40 object-contain" />}
          <h3 className="brand-font font-black text-lg text-gold-700" id="rcpt-title-type">{docType === 'Quotation' ? 'SHIDA QUOTATION' : 'SHIDA STORE'}</h3>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Fashion • Beauty • Lifestyle</p>
          <p className="text-[10px] text-slate-500 font-mono" id="rcpt-date">{sale.date}</p>
        </div>
        <div className="py-3 text-xs space-y-1 border-b border-dashed border-slate-300">
          <div className="flex justify-between"><span>Type:</span><span id="rcpt-doc-type" className="font-bold text-gold-700">{docType}</span></div>
          <div className="flex justify-between items-center gap-2"><span>Receipt #:</span><span className="flex items-center gap-2"><span id="rcpt-id" className="font-mono font-bold">{sale.invoiceNumber || sale.id}</span><button type="button" onClick={copyId} className="text-[9px] font-bold text-blue-600 underline print:hidden no-print">Copy</button></span></div>
          <div className="flex justify-between"><span>Customer:</span><span id="rcpt-customer" className="font-bold">{sale.customerName || 'Walk-in'}</span></div>
          <div className="flex justify-between"><span>Phone:</span><span id="rcpt-phone" className="font-bold">{sale.phone || '-'}</span></div>
          <div className="flex justify-between"><span>Served by:</span><span id="rcpt-staff" className="font-bold">{sale.soldByName || '-'}</span></div>
        </div>
        <div className="py-3 max-h-40 overflow-y-auto space-y-2 text-xs" id="rcpt-items-list">
          {(sale.items || []).map((i, n) => (
            <div key={n} className="flex justify-between gap-2">
              <div><div className="font-bold">{i.name}{i.variantName ? ` · ${i.variantName}` : ''}</div><div className="text-[10px] text-slate-500">{i.qty} × {formatMoney(i.price, c)}{i.discountIsActive && Number(i.regularPrice) > Number(i.price) ? <span className="line-through ml-1">{formatMoney(i.regularPrice, c)}</span> : null}</div></div>
              <div className="font-mono font-bold">{formatMoney(Number(i.price) * Number(i.qty), c)}</div>
            </div>
          ))}
        </div>
        <div className="pt-3 border-t border-dashed border-slate-300 space-y-1 text-xs">
          <div className="flex justify-between"><span>Subtotal:</span><span id="rcpt-subtotal" className="font-mono">{formatMoney(subtotal, c)}</span></div>
          <div className="flex justify-between"><span>Discount:</span><span id="rcpt-discount" className="font-mono">{formatMoney(sale.discount || 0, c)}</span></div>
          <div className="flex justify-between font-bold"><span>Grand Total:</span><span id="rcpt-total" className="font-mono text-sm text-gold-700">{formatMoney(sale.total, c)}</span></div>
          {c !== 'USD' && <p id="rcpt-usd-equivalent" className="text-[10px] text-slate-500 text-center mt-1">USD equivalent: {formatMoney(sale.totalUsd, 'USD')}</p>}
          <div className="flex justify-between"><span>Payment:</span><span id="rcpt-payment" className="font-bold">{docType || sale.method}</span></div>
          <div className="flex justify-between"><span>Paid:</span><span id="rcpt-paid" className="font-mono">{formatMoney(paid, c)}</span></div>
          {sale.paymentRows?.length > 0 && <div id="rcpt-payment-breakdown" className="text-[10px] text-slate-500 text-center mt-1">{sale.paymentRows.map((r) => `${String(r.method).replace(/_/g, ' ').toUpperCase()} ${formatMoney(r.amount, r.currency)}`).join(' · ')}</div>}
          <div className="flex justify-between"><span>Balance / Debt:</span><span id="rcpt-balance" className="font-mono font-bold">{formatMoney(Math.max(0, Number(sale.total || 0) - paid), c)}</span></div>
        </div>
        <div className="text-center pt-4 text-[10px] text-slate-500">Thank you for shopping with Shida!</div>
        <div className="mt-4 flex gap-2 no-print">
          <button onClick={() => window.print()} className="flex-1 bg-gold-600 text-black font-bold py-2 rounded-xl text-xs cursor-pointer">Print</button>
          {wa && <button onClick={() => wa.share(sale.phone, saleMessage({ ...sale, method: docType === 'Quotation' ? 'Quotation' : sale.method }, wa.branchName), `Send ${docType === 'Quotation' ? 'Quotation' : 'Receipt'} via WhatsApp`)} className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs cursor-pointer" title="Send via WhatsApp"><i className="fa-brands fa-whatsapp"></i></button>}
          <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">Close</button>
        </div>
      </div>
    </Overlay>
  );
}

// ---------------------------------------------------------------- shift details / close
export function ShiftModal({ user, branch, shift, canClose, onClose, onClosed }) {
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const base = branch?.base_currency || 'USD';
  const baseRate = rateToUSD(branch, base);
  // Hargeisa: always show the seven mobile-money buckets, including zeros (same as the original register).
  const payCards = useMemo(() => {
    if (!report) return [];
    if (branch?.code !== 'HGE') return report.payments;
    const fixed = ['ZAAD USD', 'ZAAD SLSH', 'EDAHAB USD', 'EDAHAB SLSH', 'SUCAAD PHONE USD', 'SUCAAD PHONE SLSH', 'SUCAAD WALLET USD'];
    const extra = report.payments.filter((p) => !fixed.includes(p.label));
    return [...fixed.map((label) => report.payments.find((p) => p.label === label) || { label, native: 0, currency: label.endsWith('SLSH') ? 'SLSH' : 'USD' }), ...extra];
  }, [report, branch]);

  useEffect(() => {
    let alive = true;
    loadShiftReport(user, shift).then((r) => alive && setReport(r)).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [user, shift]);

  async function doClose() {
    setClosing(true);
    try {
      await closeShift(user, branch, shift);
      toast('Shift closed and saved.', 'success'); playBeep('success');
      onClosed();
    } catch (e) { toast(`Shift could not be closed: ${e.message}`, 'error'); setClosing(false); setConfirming(false); }
  }

  return (
    <Overlay id="register-modal" onClose={closing ? undefined : onClose}>
      <div id="register-modal-content" className="bg-dark-900 border border-white/10 text-white max-w-2xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-3 border-b border-white/10">
          <div>
            <h3 id="reg-modal-title" className="font-extrabold text-base text-gold-400">Branch Register · {base} Primary</h3>
            <p id="reg-modal-date" className="text-[10px] text-slate-400">{new Date().toISOString().slice(0, 10)} · {branch?.name || 'Selected Branch'} · Opened by {shift.employeeName} at {new Date(shift.openedAt).toLocaleString()}</p>
          </div>
          <button onClick={onClose} disabled={closing} className="text-slate-400 hover:text-white no-print"><i className="fa-solid fa-xmark text-lg"></i></button>
        </div>
        {error && <p className="text-rose-400 text-xs">{error}</p>}
        {!report && !error && <div className="text-center py-8 text-slate-500 text-xs"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading shift…</div>}
        {report && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[['Sales', String(report.salesCount), 'text-white'], ['Revenue', formatMoney(report.totalUsd / baseRate, base), 'text-gold-300'], ['Paid', formatMoney(report.paidUsd / baseRate, base), 'text-emerald-400'], ['Debt', formatMoney(report.debtUsd / baseRate, base), 'text-purple-300']].map(([l, v, cls]) => (
                <div key={l} className="bg-[#111722] p-2.5 rounded-xl border border-white/10"><span className="text-[10px] text-slate-400">{l}</span><div className={`text-sm font-bold mt-1 font-mono ${cls}`}>{v}</div></div>
              ))}
            </div>
            {base !== 'USD' && <p className="text-[10px] text-slate-500">USD eq. revenue {formatMoney(report.totalUsd, 'USD')}</p>}
            {report.returnsUsd > 0 && <p className="text-[11px] text-rose-300">Returns deducted: {formatMoney(report.returnsUsd / baseRate, base)}</p>}
            <div>
              <h4 className="text-[11px] font-bold text-slate-300 mb-1.5">Payments</h4>
              {!payCards.length ? <p className="text-[11px] text-slate-500">No payments yet.</p> : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{payCards.map((p) => (
                  <div key={p.label} className="bg-dark-950 p-2.5 rounded-xl border border-white/5"><span className="text-[10px] text-slate-400">{p.label}</span><div className="text-sm font-bold text-amber-300 font-mono">{formatMoney(p.native, p.currency)}</div></div>
                ))}</div>
              )}
            </div>
            <div>
              <h4 className="text-[11px] font-bold text-slate-300 mb-1.5">Items sold</h4>
              <div className="overflow-x-auto rounded-xl border border-white/5">
                <table className="w-full text-[11px]">
                  <thead className="bg-dark-950 text-slate-400"><tr><th className="text-left p-2">Item</th><th className="p-2">Qty</th><th className="text-right p-2">Total ({base})</th><th className="text-left p-2">Payment</th></tr></thead>
                  <tbody>
                    {!report.items.length && <tr><td colSpan="4" className="p-3 text-center text-slate-500">No items sold yet.</td></tr>}
                    {report.items.map((i) => (
                      <tr key={i.key} className="border-t border-white/5"><td className="p-2">{i.name}</td><td className="p-2 text-center">{i.qty}</td><td className="p-2 text-right font-mono">{formatMoney(i.totalUsd / baseRate, base)}</td><td className="p-2 text-slate-400">{i.paymentTypes.join(', ')}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        <div className="flex gap-2 pt-2 no-print">
          <button onClick={() => window.print()} className="flex-1 bg-white/5 hover:bg-white/10 font-bold py-2.5 rounded-xl text-xs"><i className="fa-solid fa-print mr-1"></i> Print</button>
          {canClose && !confirming && <button onClick={() => setConfirming(true)} disabled={!report} className="flex-1 bg-rose-600 hover:bg-rose-700 font-bold py-2.5 rounded-xl text-xs disabled:opacity-50"><i className="fa-solid fa-lock mr-1"></i> Close Shift</button>}
          {canClose && confirming && (
            <>
              <button onClick={() => setConfirming(false)} disabled={closing} className="flex-1 bg-white/5 font-bold py-2.5 rounded-xl text-xs">Cancel</button>
              <button onClick={doClose} disabled={closing} className="flex-1 bg-rose-600 hover:bg-rose-700 font-bold py-2.5 rounded-xl text-xs">{closing ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Yes, close shift'}</button>
            </>
          )}
        </div>
        {!canClose && <p className="text-[10px] text-slate-500 text-center">Only Admin can close the shared shift.</p>}
      </div>
    </Overlay>
  );
}
