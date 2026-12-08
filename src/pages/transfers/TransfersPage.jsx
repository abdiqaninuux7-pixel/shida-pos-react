// Stock transfers between branches: request (no stock moves), Admin approve with destination prices, reject, cancel, receive.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must, rpc, PRODUCT_IMAGE_BUCKET } from '../../lib/supabase';
import { useCatalog } from '../pos/usePosData';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const qtyFmt = (v) => Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 3 });
const priceFmt = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STATUS = {
  pending_approval: ['Pending Approval', 'bg-violet-500/10 border-violet-500/20 text-violet-300'],
  in_transit: ['Approved · In Transit', 'bg-amber-500/10 border-amber-500/20 text-amber-300'],
  received: ['Received', 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'],
  rejected: ['Rejected', 'bg-rose-500/10 border-rose-500/20 text-rose-300'],
  cancelled: ['Cancelled', 'bg-white/5 border-white/10 text-slate-400'],
};

function ActionDialog({ title, message, confirmText, reasonLabel, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={busy ? undefined : onClose} z="z-[70]" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101116] text-white shadow-2xl p-5 space-y-4">
      <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-300"><i className="fa-solid fa-triangle-exclamation"></i></div><div className="text-sm font-black">{title}</div></div>
      <p className="text-xs leading-6 text-slate-300">{message}</p>
      {reasonLabel && <label className="block space-y-2"><span className="text-[11px] font-bold text-slate-300">{reasonLabel}</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows="3" maxLength="500" placeholder="Qor sababta haddii loo baahdo…" className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-xs outline-none focus:border-gold-400" /></label>}
      <div className="flex justify-end gap-2">
        <button onClick={onClose} disabled={busy} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-300">Back</button>
        <button onClick={async () => { setBusy(true); try { await onConfirm(reason.trim()); } finally { setBusy(false); } }} disabled={busy} className="rounded-xl px-4 py-2.5 text-xs font-black bg-rose-600 hover:bg-rose-500">{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : confirmText}</button>
      </div>
    </Modal>
  );
}

function ApproveModal({ transfer, lines, branchName, onClose, onDone }) {
  const toast = useToast();
  const [prices, setPrices] = useState(() => Object.fromEntries(lines.map((l) => [l.id, { cost: Number(l.unit_cost || 0).toFixed(2), sell: Number(l.source_selling_price || 0).toFixed(2) }])));
  const [busy, setBusy] = useState(false);
  const legacy = transfer.status === 'in_transit' && !transfer.approved_by;
  async function submit() {
    const p = [];
    for (const l of lines) {
      const cost = Number(prices[l.id].cost); const sell = Number(prices[l.id].sell);
      if (!Number.isFinite(cost) || cost < 0) { toast(`Enter a valid Cost Price for ${l.product_name}.`, 'error'); return; }
      if (!Number.isFinite(sell) || sell < 0) { toast(`Enter a valid Selling Price for ${l.product_name}.`, 'error'); return; }
      p.push({ transfer_line_id: l.id, cost_price: cost, selling_price: sell });
    }
    setBusy(true);
    try {
      const data = await rpc('approve_stock_transfer', { p_transfer_id: transfer.id, p_prices: p });
      let warn = 0;
      for (const job of data?.image_copies || []) {
        try {
          const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).copy(job.source_path, job.target_path); if (error) throw error;
          must(await supabase.from('products').update({ image_path: job.target_path }).eq('id', job.destination_product_id).eq('branch_id', transfer.to_branch_id));
        } catch { warn += 1; }
      }
      const dest = branchName(transfer.to_branch_id);
      toast(warn ? `Transfer ${transfer.transfer_number} reviewed. ${warn} product image(s) could not be copied; update them in the destination branch.`
        : data?.legacy_review ? `Legacy transfer ${transfer.transfer_number} reviewed. Prices saved for ${dest}; stock was not deducted again.`
          : `Transfer ${transfer.transfer_number} approved. Cost and Selling Prices saved for ${dest}. Stock is now in transit.`, warn ? 'warning' : 'success');
      onDone();
    } catch (e) { toast(e.message || 'Could not approve stock transfer.', 'error'); }
    finally { setBusy(false); }
  }
  return (
    <Modal id="shida-transfer-approve-modal" onClose={busy ? undefined : onClose}>
      <ModalHeader title="Review Prices & Approve" subtitle={`${transfer.transfer_number} · ${branchName(transfer.from_branch_id)} → ${branchName(transfer.to_branch_id)}${legacy ? ' · Legacy dispatch: stock was already deducted' : ''}`} onClose={busy ? undefined : onClose} />
      <div id="transfer-approve-price-list" className="space-y-3">
        {lines.map((l) => (
          <div key={l.id} className="bg-dark-950 border border-white/10 rounded-xl p-3 space-y-3">
            <div className="flex justify-between gap-3"><div className="font-bold text-xs">{l.product_name}{l.variant_name ? ` · ${l.variant_name}` : ''}</div><div className="text-xs font-black text-gold-300">× {qtyFmt(l.quantity)}</div></div>
            <div className="text-[10px] text-slate-500">Source prices · Cost: {priceFmt(l.unit_cost)} · Selling: {priceFmt(l.source_selling_price)}</div>
            <div className="grid grid-cols-2 gap-2">
              {[['cost', 'New Cost Price'], ['sell', 'New Selling Price']].map(([k, label]) => (
                <label key={k} className="space-y-1"><span className="block text-[10px] font-bold text-slate-300">{label}</span><input type="number" min="0" step="0.01" value={prices[l.id][k]} onChange={(e) => setPrices((s) => ({ ...s, [l.id]: { ...s[l.id], [k]: e.target.value } }))} className="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2.5 text-xs outline-none focus:border-gold-400" /></label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button id="transfer-approve-submit-btn" onClick={submit} disabled={busy} className="w-full gold-gradient text-black font-extrabold py-3 rounded-xl text-xs">{busy ? <><i className="fa-solid fa-spinner fa-spin mr-1.5"></i>Approving and dispatching...</> : <><i className="fa-solid fa-check-double mr-1.5"></i>Approve &amp; Dispatch Stock</>}</button>
    </Modal>
  );
}

function ReceiveModal({ transfer, lines, stock, branchName, onClose, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try { await rpc('receive_stock_transfer', { p_transfer_id: transfer.id, p_mappings: [] }); toast('Transfer received. Destination branch stock has been updated.', 'success'); onDone(); }
    catch (e) { toast(e.message || 'Could not receive stock transfer.', 'error'); }
    finally { setBusy(false); }
  }
  return (
    <Modal id="shida-transfer-receive-modal" onClose={busy ? undefined : onClose}>
      <ModalHeader title="Confirm Receipt" subtitle={`${transfer.transfer_number} · ${branchName(transfer.from_branch_id)} → ${branchName(transfer.to_branch_id)}`} onClose={busy ? undefined : onClose} />
      <div id="transfer-receive-mapping-list" className="space-y-3">
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 rounded-xl p-3 text-[11px]">Admin/SuperAdmin wuu oggolaaday wareejintan. Hubi tirada aad dhab ahaan heshay, kadib xaqiiji qaabilaadda. Tirada cusub waxaa lagu darayaa stock-gii hore (tusaale 10 + 5 = 15).</div>
        {lines.map((l) => {
          const cur = stock ? (stock.get(`${l.destination_product_id}:${l.destination_variant_id || 'simple'}`) || 0) : null;
          return (
            <div key={l.id} className="bg-dark-950 border border-white/5 rounded-xl p-3 space-y-2">
              <div className="flex justify-between gap-3"><div className="text-xs font-bold">{l.product_name}{l.variant_name ? ` · ${l.variant_name}` : ''}</div><div className="text-xs font-black text-gold-300">+ {qtyFmt(l.quantity)}</div></div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-white/5 p-2"><div className="text-[9px] text-slate-500">Stock hore</div><b>{cur == null ? '—' : qtyFmt(cur)}</b></div>
                <div className="rounded-lg bg-white/5 p-2"><div className="text-[9px] text-slate-500">Soo galaya</div><b className="text-gold-300">+ {qtyFmt(l.quantity)}</b></div>
                <div className="rounded-lg bg-emerald-500/10 p-2"><div className="text-[9px] text-emerald-300">Kadib qaabilaad</div><b className="text-emerald-300">{cur == null ? '—' : qtyFmt(cur + Number(l.quantity || 0))}</b></div>
              </div>
              <div className="text-[10px] text-slate-400">Cost Price: {priceFmt(l.approved_cost_price)} · Selling Price: {priceFmt(l.approved_selling_price)}</div>
            </div>
          );
        })}
      </div>
      <button id="transfer-receive-submit-btn" onClick={submit} disabled={busy} className="w-full bg-emerald-600 hover:bg-emerald-500 font-extrabold py-3 rounded-xl text-xs">{busy ? <><i className="fa-solid fa-spinner fa-spin mr-1.5"></i>Saving receipt...</> : <><i className="fa-solid fa-check mr-1.5"></i>Confirm Received &amp; Add Stock</>}</button>
    </Modal>
  );
}

export default function TransfersPage() {
  const { user, branches, canManage } = useSession();
  const toast = useToast();
  const { products, reload: reloadCatalog } = useCatalog(user);
  const others = branches.filter((b) => b.id !== user.branch_id);
  const [toBranch, setToBranch] = useState(others[0]?.id || '');
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState('1');
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState([]);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState(null);
  const [lines, setLines] = useState({});
  const [dialog, setDialog] = useState(null);
  const branchName = useCallback((id) => branches.find((b) => b.id === id)?.name || 'Other branch', [branches]);

  useEffect(() => { setDraft([]); setToBranch(others[0]?.id || ''); }, [user.branch_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    try {
      const t = must(await supabase.from('stock_transfers').select('id,business_id,from_branch_id,to_branch_id,transfer_number,status,notes,created_by,created_at,dispatched_at,approved_by,approved_at,rejected_at,rejection_reason,received_at,cancelled_at').eq('business_id', user.business_id).order('created_at', { ascending: false }).limit(100)) || [];
      const ids = t.map((x) => x.id); const by = {};
      for (let i = 0; i < ids.length; i += 100) {
        (must(await supabase.from('stock_transfer_items').select('id,transfer_id,product_name,variant_name,quantity,unit_cost,source_selling_price,approved_cost_price,approved_selling_price,destination_product_id,destination_variant_id').in('transfer_id', ids.slice(i, i + 100)).order('created_at', { ascending: true })) || []).forEach((l) => (by[l.transfer_id] ||= []).push(l));
      }
      setRows(t); setLines(by);
    } catch (e) { toast(`Transfers could not be loaded: ${e.message}`, 'error'); setRows([]); }
  }, [user.business_id, toast]);
  useEffect(() => { load(); }, [load]);

  const available = products.filter((p) => p.stock > 0);
  const product = products.find((p) => p.id === productId);
  const variant = product?.variants.find((v) => v.id === variantId);

  function addItem() {
    if (!product) { toast('Choose a product first.', 'error'); return; }
    if (product.variants.length && !variant) { toast('Choose the size / variant to transfer.', 'error'); return; }
    const avail = Number(variant ? variant.stock : product.stock) || 0; const q = Number(qty);
    if (!Number.isFinite(q) || q <= 0) { toast('Enter a quantity greater than zero.', 'error'); return; }
    const ex = draft.find((x) => x.product_id === product.id && x.variant_id === (variant?.id || null));
    const already = ex ? ex.quantity : 0;
    if (q + already > avail) { toast(`Not enough stock. Available: ${qtyFmt(avail - already)}.`, 'error'); return; }
    setDraft((d) => (ex ? d.map((x) => (x === ex ? { ...x, quantity: x.quantity + q } : x)) : [...d, { product_id: product.id, variant_id: variant?.id || null, product_name: product.name, variant_name: variant?.variant_name || null, quantity: q }]));
    setQty('1'); toast('Item added to transfer request.', 'success');
  }
  async function submit() {
    if (!toBranch) { toast('Branch information is not available.', 'error'); return; }
    if (!draft.length) { toast('Add at least one product to the transfer request.', 'error'); return; }
    setBusy(true);
    try {
      const data = await rpc('create_stock_transfer', { p_from_branch_id: user.branch_id, p_to_branch_id: toBranch, p_items: draft.map((x) => ({ product_id: x.product_id, variant_id: x.variant_id, quantity: x.quantity })), p_notes: notes || null });
      if (!data?.transfer_id) throw new Error(data?.message || 'The transfer request was not created.');
      setDraft([]); setNotes(''); load();
      toast(`Request ${data.transfer_number || ''} submitted. Stock has NOT been deducted; Admin approval is required.`, 'success');
    } catch (e) { toast(e.message || 'Could not submit stock transfer request.', 'error'); }
    finally { setBusy(false); }
  }
  async function openApprove(t) {
    try {
      const ls = must(await supabase.from('stock_transfer_items').select('id,product_name,variant_name,quantity,unit_cost,source_selling_price').eq('transfer_id', t.id).order('created_at', { ascending: true })) || [];
      if (!ls.length) throw new Error('This transfer request has no items.');
      setDialog({ kind: 'approve', t, lines: ls });
    } catch (e) { toast(`Could not open approval form: ${e.message}`, 'error'); }
  }
  async function openReceive(t) {
    try {
      const ls = must(await supabase.from('stock_transfer_items').select('id,product_name,variant_name,quantity,approved_cost_price,approved_selling_price,destination_product_id,destination_variant_id').eq('transfer_id', t.id).order('created_at', { ascending: true })) || [];
      if (!ls.length || ls.some((l) => !l.destination_product_id)) throw new Error('Admin approval is incomplete. Contact Admin.');
      const ids = [...new Set(ls.map((l) => l.destination_product_id))];
      const { data, error } = await supabase.from('inventory_levels').select('product_id,variant_id,quantity').eq('branch_id', t.to_branch_id).in('product_id', ids);
      const stock = error ? null : new Map((data || []).map((r) => [`${r.product_id}:${r.variant_id || 'simple'}`, Number(r.quantity || 0)]));
      setDialog({ kind: 'receive', t, lines: ls, stock });
    } catch (e) { toast(`Could not open receipt form: ${e.message}`, 'error'); }
  }
  const afterChange = () => { setDialog(null); load(); reloadCatalog(); };

  const cards = useMemo(() => (rows || []).map((t) => {
    const legacy = t.status === 'in_transit' && !t.approved_by;
    const [label, badge] = legacy ? ['Admin Price Review Needed', STATUS.pending_approval[1]] : (STATUS[t.status] || [t.status, 'bg-white/5 border-white/10 text-slate-300']);
    const out = t.from_branch_id === user.branch_id; const inc = t.to_branch_id === user.branch_id;
    const acts = [];
    if ((t.status === 'pending_approval' || legacy) && canManage) {
      acts.push(['approve', legacy ? 'Set Prices & Complete Admin Review' : 'Review Prices & Approve', 'bg-violet-500/15 border-violet-500/25 text-violet-200', 'fa-clipboard-check']);
      if (!legacy) acts.push(['reject', 'Reject', 'bg-rose-500/10 border-rose-500/20 text-rose-300', 'fa-xmark']);
    }
    if ((t.status === 'pending_approval' && ((out && t.created_by === user.id) || canManage)) || (legacy && (out || canManage))) acts.push(['cancel', legacy ? 'Cancel & Restore Stock' : 'Cancel Request', 'bg-white/5 border-white/10 text-slate-300', 'fa-ban']);
    if (t.status === 'in_transit' && t.approved_by && inc) acts.push(['receive', 'Confirm Receipt', 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300', 'fa-box-open']);
    if (t.status === 'in_transit' && out && !legacy) acts.push(['cancel', 'Cancel & Restore Stock', 'bg-rose-500/10 border-rose-500/20 text-rose-300', 'fa-rotate-left']);
    return { t, label, badge, out, inc, acts, legacy };
  }), [rows, user.branch_id, user.id, canManage]);

  function act(kind, t) {
    if (kind === 'approve') return openApprove(t);
    if (kind === 'receive') return openReceive(t);
    if (kind === 'reject') return setDialog({ kind: 'reject', t });
    return setDialog({ kind: 'cancel', t });
  }

  return (
    <section id="tab-transfers" className="tab-content space-y-4 animate-fade">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 bg-dark-900 rounded-3xl border border-white/5 p-4 space-y-3 text-xs">
          <h2 className="text-sm font-bold"><i className="fa-solid fa-right-left text-gold-500"></i> New Transfer Request</h2>
          <div className="flex items-center gap-2 bg-dark-950 rounded-xl p-3 border border-white/5">
            <b id="transfer-from-branch-card" className="text-gold-300">{branchName(user.branch_id)}</b><i className="fa-solid fa-arrow-right text-gold-400"></i>
            {others.length > 1 ? <select value={toBranch} onChange={(e) => setToBranch(e.target.value)} className="bg-dark-900 border border-white/10 rounded-lg px-2 py-1">{others.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select> : <b id="transfer-to-branch-card">{others[0]?.name || '—'}</b>}
          </div>
          <p id="transfer-branch-help" className="text-[10px] text-slate-500">{canManage ? 'Admin/SuperAdmin: ka dooro branch-ka diraya selector-ka kore. Codsiga waxaa ansixinaya Admin/SuperAdmin ka hor inta stock-ga aan laga jarin.' : 'Cashier: codsi wareejin ka dir branch-kaaga oo keliya. Stock-ga lama jarayo ilaa Admin/SuperAdmin oggolaado.'}</p>
          <select id="transfer-product-select" value={productId} onChange={(e) => { setProductId(e.target.value); setVariantId(''); }} className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2">
            <option value="">{available.length ? 'Select product' : 'No available stock in this branch'}</option>
            {available.map((p) => <option key={p.id} value={p.id}>{p.name} · {qtyFmt(p.stock)} available</option>)}
          </select>
          {product?.variants.length > 0 && <select id="transfer-variant-select" value={variantId} onChange={(e) => setVariantId(e.target.value)} className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2"><option value="">Select size / variant</option>{product.variants.map((v) => <option key={v.id} value={v.id}>{v.variant_name} · {qtyFmt(v.stock)} available</option>)}</select>}
          <p id="transfer-available-stock" className="text-[10px] text-slate-400">{!product ? 'Choose a product to see available stock.' : product.variants.length ? (variant ? `${qtyFmt(variant.stock)} available for ${variant.variant_name}.` : 'Choose a size / variant.') : `${qtyFmt(product.stock)} available.`}</p>
          <div className="flex gap-2"><input id="transfer-quantity" type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-24 bg-dark-950 border border-white/10 rounded-xl px-3 py-2" /><button onClick={addItem} className="flex-1 bg-white/5 hover:bg-white/10 rounded-xl font-bold"><i className="fa-solid fa-plus mr-1"></i>Add item</button></div>
          <div className="flex justify-between text-slate-400"><span>Items</span><span id="transfer-draft-count">{draft.length} item{draft.length === 1 ? '' : 's'}</span></div>
          <div id="transfer-draft-items" className="space-y-2">
            {!draft.length && <div className="text-center text-slate-500 py-4 bg-dark-950 rounded-xl">No items added yet.</div>}
            {draft.map((x, i) => <div key={i} className="flex items-center justify-between gap-3 bg-dark-950 border border-white/5 rounded-xl p-3"><div className="min-w-0"><div className="font-bold truncate">{x.product_name}</div><div className="text-[10px] text-slate-500">{x.variant_name || 'Standard'} · Qty {qtyFmt(x.quantity)}</div></div><button onClick={() => setDraft((d) => d.filter((_, j) => j !== i))} className="text-rose-300 px-2.5 py-2"><i className="fa-solid fa-trash"></i></button></div>)}
          </div>
          <textarea id="transfer-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows="2" placeholder="Notes (optional)" className="w-full bg-dark-950 border border-white/10 rounded-xl p-3" />
          <button id="transfer-submit-btn" onClick={submit} disabled={busy || !draft.length || !toBranch} className="w-full gold-gradient text-black font-extrabold py-3 rounded-xl disabled:opacity-50">{busy ? <><i className="fa-solid fa-spinner fa-spin mr-1.5"></i>Submitting request...</> : <><i className="fa-solid fa-paper-plane mr-1.5"></i>Submit for Admin Approval</>}</button>
        </div>
        <div className="lg:col-span-3 bg-dark-900 rounded-3xl border border-white/5 p-4 space-y-3">
          <div className="flex justify-between items-center"><h3 className="text-sm font-bold">Transfer history</h3><button onClick={load} className="text-xs bg-white/5 px-3 py-1.5 rounded-lg"><i className="fa-solid fa-rotate"></i></button></div>
          <div id="stock-transfer-history" className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
            {!rows && <div className="text-center text-slate-500 py-8 text-xs"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading transfers...</div>}
            {rows && !rows.length && <div className="text-center text-slate-500 py-10 text-xs"><i className="fa-solid fa-right-left text-2xl block mb-2 opacity-40"></i>Weli ma jiraan stock transfer requests.</div>}
            {cards.map(({ t, label, badge, out, inc, acts, legacy }) => (
              <article key={t.id} className="bg-dark-950 border border-white/5 rounded-2xl p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <div><div className="font-black text-xs">{t.transfer_number}</div><div className="text-[10px] text-slate-400 mt-1">{branchName(t.from_branch_id)} <i className="fa-solid fa-arrow-right text-gold-400 mx-1"></i> {branchName(t.to_branch_id)}</div><div className="text-[9px] text-slate-600 mt-1">{new Date(t.created_at).toLocaleString()}{out ? ' · Sent by your branch' : inc ? ' · Incoming to your branch' : ''}</div></div>
                  <span className={`px-2.5 py-1 rounded-full border text-[9px] font-bold ${badge}`}>{label}</span>
                </div>
                <div className="border-t border-white/5 pt-2 space-y-2">
                  {(lines[t.id] || []).map((l) => (
                    <div key={l.id} className="text-[10px] border-b border-white/5 pb-2 last:border-0 last:pb-0">
                      <div className="flex justify-between gap-3"><span className="text-slate-300 truncate">{l.product_name}{l.variant_name && <span className="text-slate-500"> ({l.variant_name})</span>}</span><b>× {qtyFmt(l.quantity)}</b></div>
                      <div className="text-[9px] text-slate-500">{t.status === 'pending_approval' ? 'Source prices' : 'Receiving branch prices'}: Cost {priceFmt(l.approved_cost_price ?? l.unit_cost)} · Selling {priceFmt(l.approved_selling_price ?? l.source_selling_price)}</div>
                    </div>
                  ))}
                </div>
                {t.notes && <div className="text-[10px] text-slate-500 italic">{t.notes}</div>}
                {legacy && <div className="text-[10px] text-violet-300">Wareejintan waxaa la diray habkii hore; Admin waa inuu dejiyo Cost Price iyo Selling Price ka hor qaabilaadda.</div>}
                {t.approved_at && <div className="text-[9px] text-amber-300">Approved {new Date(t.approved_at).toLocaleString()}</div>}
                {t.rejection_reason && <div className="text-[10px] text-rose-300">Reason: {t.rejection_reason}</div>}
                {t.received_at && <div className="text-[9px] text-emerald-400">Received {new Date(t.received_at).toLocaleString()}</div>}
                {t.cancelled_at && <div className="text-[9px] text-slate-400">Cancelled {new Date(t.cancelled_at).toLocaleString()}</div>}
                {acts.length > 0 && <div className="flex flex-wrap gap-2">{acts.map(([k, l, c, ic]) => <button key={k + l} onClick={() => act(k, t)} className={`border font-bold rounded-lg px-3 py-2 text-[10px] ${c}`}><i className={`fa-solid ${ic} mr-1`}></i>{l}</button>)}</div>}
              </article>
            ))}
          </div>
        </div>
      </div>
      {dialog?.kind === 'approve' && <ApproveModal transfer={dialog.t} lines={dialog.lines} branchName={branchName} onClose={() => setDialog(null)} onDone={afterChange} />}
      {dialog?.kind === 'receive' && <ReceiveModal transfer={dialog.t} lines={dialog.lines} stock={dialog.stock} branchName={branchName} onClose={() => setDialog(null)} onDone={afterChange} />}
      {dialog?.kind === 'reject' && <ActionDialog title="Diid codsiga wareejinta" message="Ma hubtaa inaad diidayso codsigan? Stock-ga lagama jarayo branch-ka diraya." reasonLabel="Sababta diidmada (ikhtiyaari)" confirmText="Haa, Diid" onClose={() => setDialog(null)}
        onConfirm={async (reason) => { try { await rpc('reject_stock_transfer', { p_transfer_id: dialog.t.id, p_reason: reason }); toast('Codsiga waa la diiday. Stock-ga lama jarin.', 'success'); afterChange(); } catch (e) { toast(e.message || 'Could not reject request.', 'error'); } }} />}
      {dialog?.kind === 'cancel' && <ActionDialog title="Jooji wareejinta" message="Ma hubtaa inaad joojinayso codsigan/wareejintan? Haddii stock-ga hore loo diray, waxaa dib loogu celin doonaa branch-ka diray." confirmText="Haa, Jooji" onClose={() => setDialog(null)}
        onConfirm={async () => { try { const d = await rpc('cancel_stock_transfer', { p_transfer_id: dialog.t.id }); toast(d?.stock_restored ? 'Wareejinta waa la joojiyay; stock-gii waa lagu celiyay branch-kii diray.' : 'Codsiga waa la joojiyay; stock lama beddelin.', 'success'); afterChange(); } catch (e) { toast(e.message || 'Could not cancel transfer.', 'error'); } }} />}
    </section>
  );
}
