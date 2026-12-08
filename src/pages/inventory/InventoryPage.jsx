// Inventory: product list for the active branch, add/edit with options + discount, image upload, delete/archive, categories.
import { useMemo, useRef, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { discountLabel, formatMoney, rateToUSD } from '../../lib/money';
import { removeProductImage, uploadProductImage } from '../../lib/productImages';
import { useCatalog, useProductImage } from '../pos/usePosData';
import { ConfirmModal } from '../../components/ui/Modal';
import ProductFormModal from './ProductFormModal';
import CategoryManagerModal from './CategoryManagerModal';

function Thumb({ p }) {
  const src = useProductImage(p);
  return <img src={src} loading="lazy" className="w-8 h-8 rounded-lg object-cover" alt="" />;
}

export default function InventoryPage() {
  const { user, branch } = useSession();
  const toast = useToast();
  const { products, categories, loading, error, reload } = useCatalog(user);
  const [query, setQuery] = useState('');
  const [outOnly, setOutOnly] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [catOpen, setCatOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const picker = useRef(null);
  const pickFor = useRef(null);

  const isCashier = user.role === 'Cashier';
  const isAdmin = ['Admin', 'ADMIN', 'SuperAdmin'].includes(user.role);
  const canAdd = ['Admin', 'ADMIN', 'SuperAdmin', 'Manager', 'Inventory Staff'].includes(user.role);
  const base = branch?.base_currency || 'USD';
  const factor = 1 / rateToUSD(branch, base); // USD -> branch currency

  const outCount = products.filter((p) => Number(p.stock || 0) <= 0).length;
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => (!outOnly || Number(p.stock || 0) <= 0)
      && (!q || [p.name, p.category, p.size, p.color, p.barcode, p.sku].some((v) => String(v || '').toLowerCase().includes(q))));
  }, [products, query, outOnly]);

  async function doDelete() {
    setDeleting(true);
    try {
      const data = await rpc('safe_delete_product', { p_product_id: toDelete.id });
      toast(data?.message || 'Product deleted or archived successfully.', 'success'); playBeep('success');
      setToDelete(null); reload();
    } catch (e) { toast(`Delete failed: ${e.message}`, 'error'); playBeep('error'); }
    finally { setDeleting(false); }
  }

  // Cashier: quick image replace only.
  async function onPickImage(e) {
    const file = e.target.files?.[0]; const p = pickFor.current; e.target.value = '';
    if (!file || !p) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) { toast('Choose JPG, PNG, WEBP or GIF.', 'error'); return; }
    try {
      toast('Uploading product image…', 'success');
      const path = await uploadProductImage(file, p.id, user.business_id, user.branch_id);
      must(await supabase.from('products').update({ image_path: path }).eq('id', p.id).eq('business_id', user.business_id).eq('branch_id', user.branch_id));
      if (p.imagePath && p.imagePath !== path) removeProductImage(p.imagePath).catch(() => {});
      toast('Product image updated successfully.', 'success'); reload();
    } catch (err) { toast(err.message || 'Image upload failed.', 'error'); }
  }

  return (
    <section id="tab-inventory" className="tab-content space-y-4 animate-fade">
      <div className="flex flex-wrap gap-3 justify-between items-center bg-dark-900 p-4 rounded-3xl border border-white/5">
        <h2 className="text-sm font-bold"><i className="fa-solid fa-boxes-stacked text-gold-500"></i> Inventory &amp; Items <span className="text-[10px] text-slate-400 font-normal ml-1">{products.length} items</span></h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gold-400 text-[10px]"></i>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" className="bg-dark-950 border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs w-44" />
          </div>
          {!isCashier && <button onClick={() => setCatOpen(true)} id="manage-categories-btn" className="bg-white/5 border border-gold-400/30 text-gold-300 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"><i className="fa-solid fa-tags"></i> Manage Categories</button>}
          {canAdd && <button onClick={() => setEditing('new')} id="inv-add-btn" className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"><i className="fa-solid fa-plus"></i> Add New</button>}
        </div>
      </div>

      {outCount > 0 && (
        <div id="inventory-out-of-stock-banner" className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-rose-300 text-xs font-bold"><i className="fa-solid fa-circle-exclamation"></i><span>OUT OF STOCK — Alaabta gebi ahaan dhammaatay</span><span className="bg-rose-500/20 px-2 py-1 rounded-lg">{outCount}</span></div>
          <button type="button" onClick={() => setOutOnly((v) => !v)} className="text-xs font-bold text-gold-300 hover:text-gold-200 underline">{outOnly ? 'Show All Products' : 'Show Out of Stock'}</button>
        </div>
      )}

      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl" id="inventory-table-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
              <tr><th className="p-3">Item Name</th><th className="p-3">Category</th><th className="p-3 text-right">Cost ({base})</th><th className="p-3 text-right">Price ({base})</th><th className="p-3 text-center">Stock</th><th className="p-3 text-right">Action</th></tr>
            </thead>
            <tbody id="inventory-table-body" className="divide-y divide-white/5 text-slate-300">
              {loading && <tr><td colSpan="6" className="p-4 text-center text-slate-500"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading…</td></tr>}
              {!loading && error && <tr><td colSpan="6" className="p-4 text-center text-rose-400">{error} <button onClick={reload} className="underline">Retry</button></td></tr>}
              {!loading && !error && !list.length && <tr><td colSpan="6" className="p-4 text-center text-slate-500">{outOnly ? 'No products are completely out of stock.' : 'No products found in inventory. Click "Add New" to add items.'}</td></tr>}
              {!loading && list.map((p) => (
                <tr key={p.id} className="border-b border-white/5">
                  <td className="p-3"><div className="flex items-center gap-2"><Thumb p={p} /><div className="min-w-0"><div className="font-bold">{p.name}</div>
                    {p.variants.length ? <div className="text-[9px] text-slate-400 mt-1">{p.variants.map((v, i) => <span key={v.id}>{i ? ' · ' : ''}{v.variant_name}: <b className="text-slate-300">{v.stock}</b></span>)}</div> : <div className="text-[9px] text-slate-500 mt-1">{[p.size, p.color].filter(Boolean).join(' · ')}</div>}
                  </div></div></td>
                  <td className="p-3">{p.category || 'Suudhadh'}</td>
                  <td className="p-3 text-right">{formatMoney(p.costPrice * factor, base)}</td>
                  <td className="p-3 text-right font-bold text-gold-400">
                    {p.discountIsActive
                      ? <div className="flex flex-col items-end leading-tight"><span className="discount-old-price">{formatMoney(p.regularPrice * factor, base)}</span><span>{formatMoney(p.price * factor, base)}</span><span className="glass-chip mt-1">{discountLabel(p.discountType, p.discountValue)}</span></div>
                      : formatMoney(p.price * factor, base)}
                  </td>
                  <td className={`p-3 text-center font-mono ${p.stock <= 0 ? 'text-rose-400' : p.stock <= 5 ? 'text-amber-300' : ''}`}>{p.stock}</td>
                  <td className="p-3 text-right space-x-1 whitespace-nowrap">
                    {isCashier
                      ? <button onClick={() => { pickFor.current = p; picker.current?.click(); }} className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded cursor-pointer">Edit Image</button>
                      : <>
                        <button onClick={() => setEditing(p)} className="px-2 py-1 bg-gold-500/20 text-gold-400 rounded cursor-pointer">Edit</button>
                        {isAdmin && <button onClick={() => setToDelete(p)} className="px-2 py-1 bg-rose-500/20 text-rose-500 rounded cursor-pointer">Delete / Archive</button>}
                      </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onPickImage} />

      {editing && <ProductFormModal product={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {catOpen && <CategoryManagerModal onClose={() => { setCatOpen(false); reload(); }} />}
      {toDelete && <ConfirmModal title="Delete / Archive product?" message={<>Product <b className="text-white">{toDelete.name}</b> will be deleted. If it already has sales history it is archived instead.</>} confirmLabel="Delete" busy={deleting} onClose={() => setToDelete(null)} onConfirm={doDelete} />}
    </section>
  );
}
