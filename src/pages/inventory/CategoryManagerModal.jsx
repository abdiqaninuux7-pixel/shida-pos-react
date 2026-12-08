// Business product categories: list, add, delete (blocked while products still use the category).
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import Modal, { ModalHeader } from '../../components/ui/Modal';

export const DEFAULT_PRODUCT_CATEGORIES = ['Suudhadh', 'Shaadhadh', 'Surwaalo', 'Kabo', 'Accessories', 'Garments'];

export async function loadCategories(user) {
  const q = () => supabase.from('product_categories').select('id,name').eq('business_id', user.business_id).order('name');
  let rows = must(await q()) || [];
  if (!rows.length && user.role !== 'SuperAdmin') {
    must(await supabase.from('product_categories').upsert(DEFAULT_PRODUCT_CATEGORIES.map((name) => ({ business_id: user.business_id, name })), { onConflict: 'business_id,name', ignoreDuplicates: true }));
    rows = must(await q()) || [];
  }
  return rows;
}

export default function CategoryManagerModal({ onClose }) {
  const { user } = useSession();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => loadCategories(user).then(setRows).catch((e) => toast(`Categories could not load: ${e.message}`, 'error')), [user, toast]);
  useEffect(() => { refresh(); }, [refresh]);

  async function add(e) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' '); if (!n) return;
    if (rows.some((c) => c.name.toLowerCase() === n.toLowerCase())) { toast('This category already exists.', 'error'); return; }
    setBusy(true);
    try { must(await supabase.from('product_categories').insert({ business_id: user.business_id, name: n })); setName(''); await refresh(); toast('Category added and synced to all devices.', 'success'); }
    catch (err) { toast(`Could not add category: ${err.message}`, 'error'); }
    finally { setBusy(false); }
  }
  async function remove(c) {
    setBusy(true);
    try {
      const { count, error } = await supabase.from('products').select('id', { count: 'exact', head: true }).eq('business_id', user.business_id).eq('category', c.name);
      if (error) throw error;
      if (count > 0) { toast(`Cannot delete: ${count} product(s) use this category. Reassign them first.`, 'error'); return; }
      must(await supabase.from('product_categories').delete().eq('id', c.id).eq('business_id', user.business_id));
      await refresh(); toast('Category deleted.', 'success');
    } catch (err) { toast(`Could not delete category: ${err.message}`, 'error'); }
    finally { setBusy(false); }
  }

  return (
    <Modal id="category-manager-modal" onClose={onClose}>
      <ModalHeader title="Manage Categories" subtitle="Shared by every branch of this business" onClose={onClose} />
      <form id="category-add-form" onSubmit={add} className="flex gap-2">
        <input id="new-category-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="flex-1 bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs" />
        <button disabled={busy} className="gold-gradient text-black font-bold px-4 rounded-xl text-xs">Add</button>
      </form>
      <div id="category-manager-list" className="space-y-2 max-h-[50vh] overflow-y-auto">
        {!rows.length && <p className="text-xs text-slate-500">No categories yet for this business.</p>}
        {rows.map((c) => (
          <div key={c.id} className="category-manager-row flex items-center justify-between gap-3 bg-dark-950 border border-white/5 rounded-xl px-3 py-2">
            <span className="text-xs font-semibold">{c.name}</span>
            <button type="button" disabled={busy} onClick={() => remove(c)} className="text-rose-400 hover:text-rose-300 text-xs font-bold px-2 py-1"><i className="fa-regular fa-trash-can mr-1"></i>Delete</button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
