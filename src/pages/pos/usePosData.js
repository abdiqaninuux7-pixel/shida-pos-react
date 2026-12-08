// Data hooks for the POS: branch catalog (products + stock + options), product images, and the user's cart.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, must, PRODUCT_IMAGE_BUCKET } from '../../lib/supabase';
import { salePrice } from '../../lib/money';

export function mapProduct(p, inventory, variantsByProduct) {
  const variants = variantsByProduct[String(p.id)] || [];
  const regularPrice = Number(p.selling_price || 0);
  const discountType = p.discount_type || 'percentage';
  const discountValue = Number(p.discount_value || 0);
  const discountIsActive = p.discount_is_active === true;
  const stock = variants.length ? variants.reduce((s, v) => s + Number(v.stock || 0), 0) : (inventory.get(`${p.id}:simple`) || 0);
  return {
    id: String(p.id), name: p.name, type: p.type || 'fashion', category: p.category || 'Accessories', categoryId: p.category_id || null,
    size: p.size || '', color: variants.length ? variants.map((v) => v.variant_name).join(', ') : (p.color || ''),
    variants, hasVariants: variants.length > 0,
    costPrice: Number(p.cost_price || 0), regularPrice, discountType, discountValue, discountIsActive,
    price: salePrice(regularPrice, discountType, discountValue, discountIsActive),
    minPrice: p.min_selling_price !== null && p.min_selling_price !== undefined ? Number(p.min_selling_price) : null,
    stock, imagePath: p.image_path || '', source: p.source || 'Stock', barcode: p.barcode || '', sku: p.sku || '', description: p.description || '',
  };
}

export async function fetchCatalog(user) {
  const [prodRes, invRes] = await Promise.all([
    supabase.from('products').select('*').eq('business_id', user.business_id).eq('branch_id', user.branch_id).eq('is_active', true).order('created_at', { ascending: false }).limit(1000),
    supabase.from('inventory_levels').select('product_id,variant_id,quantity').eq('business_id', user.business_id).eq('branch_id', user.branch_id).limit(5000),
  ]);
  const rows = must(prodRes) || [];
  const inv = must(invRes) || [];
  const ids = rows.map((p) => p.id);
  const variantRows = [];
  for (let i = 0; i < ids.length; i += 100) {
    variantRows.push(...(must(await supabase.from('product_variants').select('*').eq('business_id', user.business_id).in('product_id', ids.slice(i, i + 100)).eq('is_active', true).order('created_at', { ascending: true })) || []));
  }
  const inventory = new Map();
  inv.forEach((r) => inventory.set(`${r.product_id}:${r.variant_id || 'simple'}`, Number(r.quantity || 0)));
  const byProduct = {};
  variantRows.forEach((v) => {
    (byProduct[String(v.product_id)] ||= []).push({ id: v.id, variant_name: v.variant_name, stock: inventory.get(`${v.product_id}:${v.id}`) || 0 });
  });
  return rows.map((p) => mapProduct(p, inventory, byProduct));
}

export function useCatalog(user) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!user?.business_id || !user?.branch_id) return;
    setLoading(true); setError('');
    try {
      const [list, cats] = await Promise.all([
        fetchCatalog(user),
        supabase.from('product_categories').select('id,name').eq('business_id', user.business_id).order('name').then(must),
      ]);
      setProducts(list); setCategories(cats || []);
    } catch (e) { setError(e.message || 'Products could not be loaded.'); }
    finally { setLoading(false); }
  }, [user?.business_id, user?.branch_id]);

  useEffect(() => { reload(); }, [reload]);
  return { products, setProducts, categories, loading, error, reload };
}

// ---------------------------------------------------------------- product images (private bucket)
const imageCache = new Map(); // path -> Promise<objectURL>
const FALLBACK = { dirac: '/fallbacks/dirac.jpg', hijab: '/fallbacks/hijab.jpg', bag: '/fallbacks/bag.jpg', shoes: '/fallbacks/shoes.jpg', shirt: '/fallbacks/shirt.jpg' };
export function fallbackImage(p) {
  const t = String(p?.category || p?.type || p?.name || '').toLowerCase();
  if (/hijab|xijaab|scarf|shawl/.test(t)) return FALLBACK.hijab;
  if (/bag|boorso|handbag|purse/.test(t)) return FALLBACK.bag;
  if (/shoe|kabo|heel|sandal/.test(t)) return FALLBACK.shoes;
  if (/shirt|shaadh|blouse|top/.test(t)) return FALLBACK.shirt;
  return FALLBACK.dirac;
}
export function useProductImage(product) {
  const path = String(product?.imagePath || '').trim();
  const [src, setSrc] = useState(() => (/^(https?:|data:image\/)/i.test(path) ? path : ''));
  useEffect(() => {
    let alive = true;
    if (!path) { setSrc(''); return undefined; }
    if (/^(https?:|data:image\/)/i.test(path)) { setSrc(path); return undefined; }
    if (!imageCache.has(path)) {
      imageCache.set(path, supabase.storage.from(PRODUCT_IMAGE_BUCKET).download(path).then(({ data, error }) => {
        if (error || !(data instanceof Blob)) throw error || new Error('bad image');
        return URL.createObjectURL(data);
      }));
    }
    imageCache.get(path).then((u) => alive && setSrc(u)).catch(() => { imageCache.delete(path); if (alive) setSrc(''); });
    return () => { alive = false; };
  }, [path]);
  return src || fallbackImage(product);
}

// ---------------------------------------------------------------- cart (prices kept in USD, synced per user + branch)
export function useCart(user) {
  const [cart, setCart] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    supabase.from('shida_pos_carts').select('items').eq('user_id', user.id).eq('branch_id', user.branch_id).maybeSingle()
      .then(({ data }) => { if (alive) { setCart(Array.isArray(data?.items) ? data.items : []); setLoaded(true); } });
    return () => { alive = false; };
  }, [user.id, user.branch_id]);

  useEffect(() => {
    if (!loaded) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      supabase.from('shida_pos_carts').upsert({ user_id: user.id, business_id: user.business_id || null, branch_id: user.branch_id, items: cart, updated_at: new Date().toISOString() }, { onConflict: 'user_id,branch_id' })
        .then(({ error }) => { if (error) console.error('Cart sync failed:', error); });
    }, 300);
    return () => clearTimeout(timer.current);
  }, [cart, loaded, user.id, user.business_id, user.branch_id]);

  return { cart, setCart, loaded };
}
