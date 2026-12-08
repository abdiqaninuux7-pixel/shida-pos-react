// Super Admin: WhatsApp number per branch (used by receipt / debt / customer share buttons).
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import { dialCode } from '../../lib/whatsapp';

function BranchCard({ branch, cfg, onSaved }) {
  const { user } = useSession();
  const toast = useToast();
  const dial = dialCode(branch);
  const saved = String(cfg?.phone_e164 || '');
  const [phone, setPhone] = useState(saved.startsWith(dial) ? saved.slice(dial.length) : saved);
  const [label, setLabel] = useState(cfg?.display_label || `SHIDA ${branch.name}`);
  const [enabled, setEnabled] = useState(!!cfg?.is_enabled);
  const [busy, setBusy] = useState(false);
  const active = !!(saved && cfg?.is_enabled);
  async function save() {
    let d = phone.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2);
    if (d && dial && !d.startsWith(dial)) { if (d.startsWith('0')) d = d.slice(1); d = dial + d; }
    if (d && !/^[1-9][0-9]{7,14}$/.test(d)) { toast(`Geli lambar sax ah oo leh 8 ilaa 15 lambar, tusaale +${dial}...`, 'error'); return; }
    if (enabled && !d) { toast('Geli WhatsApp number ka hor inta aadan Enable samayn.', 'error'); return; }
    setBusy(true);
    try {
      must(await supabase.from('branch_whatsapp_settings').upsert({ branch_id: branch.id, business_id: user.business_id, phone_e164: d || null, display_label: label.trim() || `SHIDA ${branch.name}`, is_enabled: enabled, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'branch_id' }));
      toast(`${branch.name} WhatsApp settings saved.`, 'success'); onSaved();
    } catch (e) { toast(e.message || 'Could not save WhatsApp number.', 'error'); }
    finally { setBusy(false); }
  }
  function test() {
    const d = (dial && !phone.replace(/\D/g, '').startsWith(dial) ? dial : '') + phone.replace(/\D/g, '').replace(/^0/, '');
    if (!d) { toast('Save a number first.', 'error'); return; }
    window.open(`https://wa.me/${d}?text=${encodeURIComponent(`SHIDA ${branch.name} WhatsApp test`)}`, '_blank', 'noopener');
  }
  return (
    <article className={`bg-dark-900 border ${active ? 'border-emerald-500/25' : 'border-amber-500/20'} rounded-3xl p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-sm">{branch.name} Branch</h3><p className="text-[10px] text-slate-500 mt-1">Country calling code: +{dial || 'Enter full international number'}</p></div><span className={`rounded-full border px-2.5 py-1 text-[9px] font-black ${active ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/25 bg-amber-500/10 text-amber-300'}`}>{active ? 'ACTIVE' : 'NOT CONFIGURED'}</span></div>
      <label className="block space-y-1.5"><span className="text-[10px] font-bold text-slate-400">WhatsApp Number</span><div className="flex items-center rounded-xl border border-white/10 bg-dark-950 overflow-hidden"><span className="px-3 py-2.5 text-xs font-black text-emerald-300 bg-white/5">+{dial}</span><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={branch.code === 'UK' ? '7700 900123' : '63 1234567'} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none" /></div></label>
      <label className="block space-y-1.5"><span className="text-[10px] font-bold text-slate-400">Display Name (optional)</span><input value={label} maxLength="80" onChange={(e) => setLabel(e.target.value)} className="w-full rounded-xl border border-white/10 bg-dark-950 px-3 py-2.5 text-xs outline-none" /></label>
      <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-emerald-500" /> Enable WhatsApp for this branch</label>
      <div className="flex flex-wrap gap-2"><button onClick={save} disabled={busy} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black hover:bg-emerald-500"><i className="fa-solid fa-floppy-disk mr-1"></i>Save Number</button><button onClick={test} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold"><i className="fa-brands fa-whatsapp mr-1"></i>Test</button></div>
      <p className="text-[9px] text-slate-500">{cfg?.updated_at ? `Last updated: ${new Date(cfg.updated_at).toLocaleString()}` : 'No number saved yet.'}</p>
    </article>
  );
}

export default function WhatsappSettingsPage() {
  const { user } = useSession();
  const toast = useToast();
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    try {
      const [b, s] = await Promise.all([
        supabase.from('branches').select('id,name,code').eq('business_id', user.business_id).eq('is_active', true).order('name').then(must),
        supabase.from('branch_whatsapp_settings').select('branch_id,phone_e164,display_label,is_enabled,updated_at').eq('business_id', user.business_id).then(must),
      ]);
      setData({ branches: b || [], settings: Object.fromEntries((s || []).map((x) => [x.branch_id, x])) });
    } catch (e) { toast(`WhatsApp settings could not load: ${e.message}`, 'error'); setData({ branches: [], settings: {} }); }
  }, [user.business_id, toast]);
  useEffect(() => { load(); }, [load]);
  if (user.role !== 'SuperAdmin') return <section className="tab-content p-6 text-center text-slate-400 text-xs">WhatsApp numbers can only be configured by Super Admin.</section>;
  const total = data?.branches.length || 0; const configured = data ? data.branches.filter((b) => data.settings[b.id]?.phone_e164 && data.settings[b.id]?.is_enabled).length : 0;
  return (
    <section id="tab-whatsapp-settings" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex justify-between items-center"><h2 className="text-sm font-bold"><i className="fa-brands fa-whatsapp text-emerald-400"></i> WhatsApp Settings</h2><button onClick={load} className="bg-white/5 px-3 py-2 rounded-xl text-xs"><i className="fa-solid fa-rotate"></i></button></div>
      <div id="shida-whatsapp-summary" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><p className="text-[10px] text-slate-400">Active Branch Numbers</p><p className="text-2xl font-black text-emerald-300">{configured} / {total}</p></div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><p className="text-[10px] text-slate-400">Waiting for Numbers</p><p className="text-2xl font-black text-amber-300">{total - configured}</p></div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4"><p className="text-[10px] text-slate-400">Chat Entry Points</p><p className="text-2xl font-black text-gold-300">Receipts · Debts · Customers</p></div>
      </div>
      <div id="shida-whatsapp-branch-cards" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {!data && <div className="bg-dark-900 border border-white/5 rounded-2xl p-5 text-xs text-slate-400"><i className="fa-solid fa-spinner fa-spin mr-2"></i>Loading branch settings...</div>}
        {data?.branches.map((b) => <BranchCard key={`${b.id}-${data.settings[b.id]?.updated_at || ''}`} branch={b} cfg={data.settings[b.id]} onSaved={load} />)}
      </div>
    </section>
  );
}
