// Add / edit product. Prices are typed in the branch currency and stored in USD (same as the original system).
import { useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase, must, rpc } from '../../lib/supabase';
import { formatMoney, rateToUSD, salePrice } from '../../lib/money';
import { removeProductImage, uploadProductImage } from '../../lib/productImages';
import { useProductImage } from '../pos/usePosData';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const inputCls = 'w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-gold-500';
const num = (v) => (v === '' || v === null || v === undefined ? '' : String(Number(Number(v).toFixed(2))));

export default function ProductFormModal({ product, categories, onClose, onSaved }) {
  const { user, branch } = useSession();
  const toast = useToast();
  const base = branch?.base_currency || 'USD';
  const rate = rateToUSD(branch, base); // branch currency -> USD
  const editing = !!product;
  const [f, setF] = useState(() => ({
    name: product?.name || '', category: product?.category || categories[0]?.name || '', size: product?.size || '', color: product && !product.variants.length ? product.color : '',
    stock: product && !product.variants.length ? String(product.stock) : '0',
    cost: product ? num(product.costPrice / rate) : '', price: product ? num(product.regularPrice / rate) : '', min: product?.minPrice != null ? num(product.minPrice / rate) : '',
    discountActive: product?.discountIsActive === true, discountType: product?.discountType || 'percentage',
    discountValue: product ? (product.discountType === 'fixed' ? num(product.discountValue / rate) : String(product.discountValue || 0)) : '0',
  }));
  const [hasVariants, setHasVariants] = useState(!!product?.variants.length);
  const [variants, setVariants] = useState(() => (product?.variants.length ? product.variants.map((v) => ({ id: v.id, variant_name: v.variant_name, stock: String(v.stock) })) : [{ id: null, variant_name: '', stock: '0' }]));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const currentImg = useProductImage(product || { category: f.category });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const priceN = Number(f.price) || 0; const discN = Number(f.discountValue) || 0;
  const sale = salePrice(priceN, f.discountType, discN, f.discountActive);
  const variantTotal = variants.reduce((s, v) => s + (Number(v.stock) || 0), 0);
  const warning = useMemo(() => {
    const min = f.min === '' ? null : Number(f.min);
    if (min !== null && (f.discountActive ? sale : priceN) < min - 0.000001) return `Selling price must be at least ${formatMoney(min, base)}.`;
    return '';
  }, [f.min, f.discountActive, sale, priceN, base]);
  const cats = useMemo(() => [...new Set([...categories.map((c) => c.name), f.category].filter(Boolean))], [categories, f.category]);

  async function save(e) {
    e.preventDefault();
    if (saving) return;
    const name = f.name.trim();
    const minPrice = f.min === '' ? null : Number(f.min);
    if (!name) { toast('Enter a product name.', 'error'); return; }
    if (!(priceN > 0)) { toast('Selling price must be greater than zero.', 'error'); return; }
    if (minPrice !== null && (!Number.isFinite(minPrice) || priceN < minPrice)) { toast(`Selling price cannot be below minimum selling price (${formatMoney(minPrice, base)}).`, 'error'); return; }
    if (discN < 0 || (f.discountType === 'percentage' && discN > 100)) { toast('Enter a valid discount value. Percentage must be between 0 and 100.', 'error'); return; }
    if (f.discountActive && (discN <= 0 || sale <= 0)) { toast('The active discount must leave a positive selling price.', 'error'); return; }
    if (f.discountActive && minPrice !== null && sale < minPrice - 0.000001) { toast(`Discounted price cannot be below minimum selling price (${formatMoney(minPrice, base)}).`, 'error'); return; }
    const opts = variants.map((v) => ({ id: v.id || null, variant_name: v.variant_name.trim(), stock: Number(v.stock) }));
    if (hasVariants) {
      if (!opts.length) { toast('Add at least one color / option.', 'error'); return; }
      const names = opts.map((v) => v.variant_name.toLowerCase());
      if (names.some((n) => !n) || new Set(names).size !== names.length) { toast('Every option needs a unique name.', 'error'); return; }
      if (opts.some((v) => !Number.isFinite(v.stock) || v.stock < 0 || !Number.isInteger(v.stock))) { toast('Option stock cannot be negative or invalid.', 'error'); return; }
    }
    const simpleStock = Math.floor(Number(f.stock) || 0);
    if (!hasVariants && simpleStock < 0) { toast('Stock cannot be negative.', 'error'); return; }
    if (product?.variants.length && !hasVariants && product.variants.some((v) => v.stock > 0)) { toast('This product still has option stock. Set every option stock to zero before switching back to a single-stock product.', 'error'); return; }

    setSaving(true);
    const productId = product?.id || crypto.randomUUID();
    let uploaded = null; let saved = false;
    try {
      if (file) uploaded = await uploadProductImage(file, productId, user.business_id, user.branch_id);
      const simpleColor = f.color.trim() || 'Navy';
      const payload = {
        name, category: f.category, size: f.size.trim() || '48/50', color: hasVariants ? opts.map((v) => v.variant_name).join(', ') : simpleColor,
        selling_price: priceN * rate, discount_type: f.discountType, discount_value: f.discountType === 'fixed' ? discN * rate : discN, discount_is_active: f.discountActive,
        cost_price: (Number(f.cost) || 0) * rate, min_selling_price: minPrice === null ? null : minPrice * rate,
        stock: hasVariants ? (editing ? Number(product.stock || 0) : variantTotal) : simpleStock,
        image_path: uploaded || product?.imagePath || null, source: product?.source || 'Cash Account',
      };
      if (editing) must(await supabase.from('products').update(payload).eq('id', productId).eq('business_id', user.business_id).eq('branch_id', user.branch_id));
      else must(await supabase.from('products').insert([{ id: productId, business_id: user.business_id, branch_id: user.branch_id, ...payload, type: 'fashion' }]));
      if (!hasVariants && !product?.variants.length) {
        must(await supabase.from('inventory_levels').upsert({ business_id: user.business_id, branch_id: user.branch_id, product_id: productId, variant_id: null, quantity: simpleStock, updated_at: new Date().toISOString() }, { onConflict: 'branch_id,product_id,variant_id' }));
      }
      saved = true;
      if (hasVariants || product?.variants.length) {
        await rpc('save_product_variants_for_branch', { p_product_id: productId, p_branch_id: user.branch_id, p_variants: hasVariants ? opts : [] });
        if (!hasVariants && editing) must(await supabase.from('products').update({ stock: simpleStock, color: simpleColor }).eq('id', productId).eq('business_id', user.business_id).eq('branch_id', user.branch_id));
      }
      if (uploaded && product?.imagePath && product.imagePath !== uploaded) removeProductImage(product.imagePath).catch(() => {});
      toast('Product saved. Branch stock and options synchronized.', 'success'); playBeep('success');
      onSaved();
    } catch (err) {
      if (!editing && saved) { try { await supabase.rpc('safe_delete_product', { p_product_id: productId }); saved = false; } catch { /* ignore */ } }
      if (uploaded && !saved) removeProductImage(uploaded).catch(() => {});
      toast(`Failed to save product: ${err.message || 'Database or Storage error'}`, 'error'); playBeep('error');
    } finally { setSaving(false); }
  }

  function pickFile(e) {
    const fl = e.target.files?.[0]; if (!fl) return;
    if (!fl.type.startsWith('image/')) { toast('Choose a valid product image.', 'error'); return; }
    setFile(fl); setPreview(URL.createObjectURL(fl));
  }

  return (
    <Modal id="add-product-modal" onClose={saving ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-2xl w-full rounded-3xl p-6 shadow-2xl relative space-y-4 animate-fade max-h-[92vh] overflow-y-auto">
      <ModalHeader title={editing ? 'Edit Product' : 'Add New Product'} subtitle={`${branch?.name || ''} · prices in ${base}`} onClose={saving ? undefined : onClose} />
      <form id="product-form" onSubmit={save} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><label className="block text-slate-400 mb-1">Product Name</label><input id="prod-name" value={f.name} onChange={set('name')} className={inputCls} required /></div>
          <div><label className="block text-slate-400 mb-1">Category</label><select id="prod-category" value={f.category} onChange={set('category')} className={inputCls}>{cats.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="block text-slate-400 mb-1">Size</label><input id="prod-size" value={f.size} onChange={set('size')} placeholder="48/50" className={inputCls} /></div>
        </div>

        <div id="prod-variant-panel" className="bg-dark-950 rounded-2xl border border-white/5 p-3 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer"><span className="font-bold text-gold-300">Colors / Options (each with its own stock)</span><input id="prod-has-variants" type="checkbox" checked={hasVariants} onChange={(e) => setHasVariants(e.target.checked)} className="accent-amber-400 w-4 h-4" /></label>
          {hasVariants ? (
            <div id="prod-variants-editor" className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="flex gap-2">
                  <input value={v.variant_name} onChange={(e) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, variant_name: e.target.value } : x)))} placeholder="e.g. Black / 42" className={inputCls} />
                  <input type="number" min="0" step="1" value={v.stock} onChange={(e) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} className={`${inputCls} w-24 text-right`} />
                  <button type="button" onClick={() => setVariants((l) => l.filter((_, j) => j !== i))} disabled={variants.length === 1 || (v.id && Number(v.stock) > 0)} title={v.id && Number(v.stock) > 0 ? 'Set stock to 0 before removing' : 'Remove'} className="px-3 rounded-xl bg-rose-500/15 text-rose-400 disabled:opacity-30"><i className="fa-solid fa-trash-can"></i></button>
                </div>
              ))}
              <div className="flex justify-between items-center"><button type="button" onClick={() => setVariants((l) => [...l, { id: null, variant_name: '', stock: '0' }])} className="text-gold-400 font-bold"><i className="fa-solid fa-plus mr-1"></i>Add option</button><span id="prod-variants-total" className="text-slate-400">Total stock: <b className="text-white">{variantTotal}</b></span></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-slate-400 mb-1">Color</label><input id="prod-color" value={f.color} onChange={set('color')} placeholder="Navy" className={inputCls} /></div>
              <div><label className="block text-slate-400 mb-1">Stock quantity</label><input id="prod-stock" type="number" min="0" step="1" value={f.stock} onChange={set('stock')} className={inputCls} /></div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label className="block text-slate-400 mb-1">Estimated Cost Price ({base})</label><input id="prod-cost" type="number" step="any" min="0" value={f.cost} onChange={set('cost')} className={inputCls} /></div>
          <div><label className="block text-gold-400 font-bold mb-1">Selling Price ({base})</label><input id="prod-price" type="number" step="any" min="0" value={f.price} onChange={set('price')} className={`${inputCls} border-gold-500/40`} required /></div>
          <div><label className="block text-slate-400 mb-1">Minimum Selling Price ({base}) [Optional]</label><input id="prod-min-price" type="number" step="any" min="0" value={f.min} onChange={set('min')} className={inputCls} /></div>
        </div>
        {base !== 'USD' && <p className="text-[10px] text-slate-500">Qiimaha waxaa lagu kaydinayaa USD base; halkan waxaad ku gelinaysaa {base}.</p>}

        <div id="product-discount-panel" className="bg-dark-950 rounded-2xl border border-white/5 p-3 space-y-3">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none"><input id="prod-discount-active" type="checkbox" checked={f.discountActive} onChange={set('discountActive')} className="accent-amber-400 w-4 h-4" /><span id="prod-discount-status-label" className="font-bold">{f.discountActive ? 'Discount ON' : 'Discount OFF'}</span></label>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="prod-discount-type" className="block text-slate-400 mb-1">Discount Type</label><select id="prod-discount-type" value={f.discountType} onChange={set('discountType')} className={inputCls}><option value="percentage">Percentage (%)</option><option value="fixed">Fixed Amount ({base})</option></select></div>
            <div><label htmlFor="prod-discount-value" className="block text-slate-400 mb-1">Discount Value ({f.discountType === 'fixed' ? base : '%'})</label><input id="prod-discount-value" type="number" step="any" min="0" value={f.discountValue} onChange={set('discountValue')} className={inputCls} /></div>
          </div>
          <div className="flex justify-between text-[11px]"><span className="text-slate-400">Regular: <b id="prod-discount-regular" className="text-white">{formatMoney(priceN, base)}</b></span><span className="text-slate-400">Sale price: <b id="prod-discount-preview" className="text-emerald-400">{formatMoney(f.discountActive ? sale : priceN, base)}</b></span></div>
          {warning && <p id="prod-discount-warning" className="text-rose-400 text-[11px] font-bold">{warning}</p>}
        </div>

        <div className="flex items-center gap-3">
          <img src={preview || currentImg} alt="" className="w-16 h-16 rounded-xl object-cover border border-white/10" />
          <div className="flex-1"><label className="block text-slate-400 mb-1">Product Image (optional, auto-compressed)</label><input id="prod-file-input" type="file" accept="image/*" onChange={pickFile} className="text-[11px] text-slate-300" /></div>
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-bold">Cancel</button>
          <button id="product-save-btn" type="submit" disabled={saving} className="flex-1 gold-gradient text-black font-extrabold py-3 rounded-xl disabled:opacity-60">{saving ? <><i className="fa-solid fa-spinner fa-spin mr-1.5"></i> Saving Product...</> : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
