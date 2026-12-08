// SHIDA Platform Control Center (Super Admin only): businesses, branches, billing, users, support access, health/usage, audit, settings.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { supabase, must } from '../../lib/supabase';
import Modal, { ModalHeader } from '../../components/ui/Modal';

const money = (n, c = 'USD') => `${new Intl.NumberFormat('en-US', { style: 'currency', currency: c === 'SLSH' ? 'USD' : c, maximumFractionDigits: 2 }).format(Number(n || 0))}${c === 'SLSH' ? ' SLSH' : ''}`;
const isExpired = (b) => !!(b.expiry_date && new Date(`${b.expiry_date}T23:59:59`).getTime() < Date.now());
const statusOf = (b) => (b.is_active === false ? 'SUSPENDED' : isExpired(b) ? 'EXPIRED' : 'ACTIVE');
const TABS = ['overview', 'businesses', 'billing', 'users', 'support', 'health', 'audit', 'settings'];
const CURS = ['USD', 'GBP', 'SLSH'];
const MODULES = { dashboard: ['view'], pos: ['view', 'create', 'edit', 'delete'], sales: ['view', 'create', 'edit', 'delete'], inventory: ['view', 'create', 'edit', 'delete'], purchases: ['view', 'create', 'edit', 'delete'], customers: ['view', 'create', 'edit', 'delete'], debts: ['view', 'create', 'edit', 'delete'], expenses: ['view', 'create', 'edit', 'delete'], shifts: ['view', 'create', 'edit', 'delete'], reports: ['view'], transfers: ['view', 'create', 'edit', 'delete'], settings: ['view', 'edit'], users: ['view'] };
const MODULE_LABELS = { dashboard: 'Dashboard', pos: 'POS / Sales Screen', sales: 'Sales & Sales History', inventory: 'Inventory & Products', purchases: 'Purchases & Suppliers', customers: 'Customers', debts: 'Debts & Payments', expenses: 'Expenses', shifts: 'Cash Shifts', reports: 'Reports', transfers: 'Stock Transfers', settings: 'Business Settings', users: 'View Users' };
const bytes = (v) => { if (v == null || !Number.isFinite(Number(v))) return 'Not measured'; const n = Math.max(0, Number(v)); if (n < 1024) return `${n.toFixed(0)} B`; if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`; if (n < 1073741824) return `${(n / 1048576).toFixed(2)} MB`; return `${(n / 1073741824).toFixed(3)} GB`; };
const count = (v) => (v == null || !Number.isFinite(Number(v)) ? 'Not measured' : Number(v).toLocaleString());
const inp = 'pc-input w-full';

function Panel({ title, children, actions }) {
  return <div className="pc-panel bg-dark-950 border border-white/5 rounded-2xl p-4 space-y-3"><div className="flex justify-between items-center gap-2"><h3 className="text-xs font-black text-gold-300">{title}</h3>{actions}</div>{children}</div>;
}
function Tbl({ head, children, empty, rows }) {
  return <div className="overflow-x-auto"><table className="pc-table w-full text-xs"><thead><tr>{head.map((h) => <th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>{rows === 0 ? <tr><td colSpan={head.length} className="p-3 text-slate-500">{empty}</td></tr> : children}</tbody></table></div>;
}
const pick = (e) => [...e.target.selectedOptions].map((o) => o.value);

export default function SuperadminPage({ goTo }) {
  const { user, support, enterSupport, exitSupport } = useSession();
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [base, setBase] = useState({ businesses: [], users: [], branches: [] });
  const [overview, setOverview] = useState({ revenue: '—', fee: '—', alerts: [] });
  const [billing, setBilling] = useState({ plans: [], payments: [] });
  const [perms, setPerms] = useState([]);
  const [supportRows, setSupportRows] = useState([]);
  const [audit, setAudit] = useState([]);
  const [health, setHealth] = useState([]);
  const [usage, setUsage] = useState({ history: [], config: {}, logs: false, logsError: '', status: '' });
  const [settings, setSettings] = useState(null);
  const [suspend, setSuspend] = useState(null);
  const ok = user.role === 'SuperAdmin';

  const log = useCallback(async (action, type, id, details = {}) => {
    const { error } = await supabase.from('platform_audit_logs').insert({ actor_id: user.id, action, target_type: type || null, target_id: String(id ?? '') || null, details });
    if (error) console.warn('Platform audit log could not be saved:', error.message);
  }, [user.id]);
  const run = useCallback(async (fn, msg) => { try { await fn(); } catch (e) { toast(`${msg ? `${msg}: ` : ''}${e.message}`, 'error'); } }, [toast]);

  const loadBase = useCallback(async () => {
    const [b, u, br, p] = await Promise.all([
      supabase.from('businesses').select('id,name,created_at,expiry_date,is_active,custom_suspension_msg,base_currency').order('created_at', { ascending: false }).then(must),
      supabase.from('profiles').select('id,email,full_name,role,business_id,branch_id,is_platform_admin').then(must),
      supabase.from('branches').select('id,business_id,name,code,is_active,base_currency,allowed_currencies').order('name').then(must),
      supabase.from('user_branch_permissions').select('user_id,branch_id,permissions').then(must),
    ]);
    setBase({ businesses: b || [], users: u || [], branches: br || [] }); setPerms(p || []);
    return b || [];
  }, []);
  const loadOverview = useCallback(async () => {
    const businesses = await loadBase();
    const [pay, set] = await Promise.all([
      supabase.from('platform_subscription_payments').select('amount,currency,platform_fee_amount,status').eq('status', 'paid').then(must),
      supabase.from('platform_settings').select('key,value').in('key', ['platform_commission']),
    ]);
    void set;
    const t = {}; (pay || []).forEach((x) => { const c = x.currency || 'USD'; t[c] ||= { g: 0, f: 0 }; t[c].g += Number(x.amount || 0); t[c].f += Number(x.platform_fee_amount || 0); });
    const alerts = businesses.map((b) => { if (!b.expiry_date) return null; const days = Math.ceil((new Date(`${b.expiry_date}T23:59:59`).getTime() - Date.now()) / 86400000); return days >= 0 && days <= 7 ? { b, days } : null; }).filter(Boolean).sort((a, c) => a.days - c.days);
    setOverview({ revenue: Object.entries(t).map(([c, v]) => `${money(v.g, c)} ${c}`).join(' · ') || money(0), fee: Object.entries(t).map(([c, v]) => `${money(v.f, c)} ${c}`).join(' · ') || money(0), alerts });
  }, [loadBase]);
  const loadBilling = useCallback(async () => {
    const [p, py] = await Promise.all([supabase.from('platform_subscription_plans').select('*').order('duration_days').then(must), supabase.from('platform_subscription_payments').select('*').order('created_at', { ascending: false }).limit(100).then(must)]);
    setBilling({ plans: p || [], payments: py || [] });
  }, []);
  const loadSupport = useCallback(async () => setSupportRows(must(await supabase.from('platform_support_sessions').select('*').order('started_at', { ascending: false }).limit(30)) || []), []);
  const loadAudit = useCallback(async () => setAudit(must(await supabase.from('platform_audit_logs').select('*').order('created_at', { ascending: false }).limit(100)) || []), []);
  const loadUsage = useCallback(async (refresh = false) => {
    setUsage((u) => ({ ...u, status: refresh ? 'Collecting database and storage measurements...' : u.status, busy: refresh }));
    try {
      if (refresh) {
        const { data, error } = await supabase.functions.invoke('platform-usage-monitor', { body: { refresh: true } });
        if (error) throw error; if (data?.error) throw new Error(data.error);
        setUsage({ history: data.history || [data.snapshot].filter(Boolean), config: data.config || {}, logs: !!data.logs_available, logsError: data.logs_error || '' });
      } else {
        const [snap, set] = await Promise.all([supabase.from('platform_usage_snapshots').select('*').order('collected_at', { ascending: false }).limit(30).then(must), supabase.from('platform_settings').select('value').eq('key', 'usage_monitor_config').maybeSingle().then(must)]);
        setUsage({ history: snap || [], config: set?.value || {}, logs: !!snap?.[0]?.logs_available, logsError: snap?.[0]?.notes?.logs_error || '' });
      }
    } catch (e) { setUsage((u) => ({ ...u, busy: false, status: `Usage monitor error: ${e.message}` })); toast(`Usage monitor: ${e.message}`, 'error'); }
  }, [toast]);
  const loadHealth = useCallback(async () => {
    const rows = [];
    try { const r = await supabase.from('businesses').select('id', { count: 'exact', head: true }); if (r.error) throw r.error; rows.push(['Database / Data API', 'Connected', 'success', `Business records query succeeded (${r.count ?? 'count unavailable'}).`]); } catch (e) { rows.push(['Database / Data API', 'Error', 'error', e.message]); }
    try { const r = await supabase.from('platform_settings').select('key').limit(1); if (r.error) throw r.error; rows.push(['Platform settings table', 'Accessible', 'success', 'RLS-protected settings query succeeded.']); } catch (e) { rows.push(['Platform settings table', 'Error', 'error', e.message]); }
    setHealth(rows); loadUsage(false);
  }, [loadUsage]);
  const loadSettings = useCallback(async () => {
    const v = Object.fromEntries((must(await supabase.from('platform_settings').select('key,value')) || []).map((x) => [x.key, x.value]));
    setSettings({ name: v.platform_identity?.name || 'SHIDA POS', commission: String(v.platform_commission?.percent ?? 15), currency: v.platform_identity?.currency || 'USD', maintenance: !!v.maintenance_mode?.enabled, message: v.maintenance_mode?.message || '' });
  }, []);

  useEffect(() => { if (ok) run(loadOverview, 'Platform refresh failed'); }, [ok, run, loadOverview]);
  useEffect(() => {
    if (!ok) return;
    const map = { businesses: loadBase, billing: async () => { await loadBase(); await loadBilling(); }, users: loadBase, support: async () => { await loadBase(); await loadSupport(); }, health: loadHealth, audit: loadAudit, settings: loadSettings };
    if (map[tab]) run(map[tab]);
  }, [tab, ok, run, loadBase, loadBilling, loadSupport, loadHealth, loadAudit, loadSettings]);

  if (!ok) return <section className="tab-content p-6 text-center text-slate-400 text-xs">Only Super Admin can open Platform Control Center.</section>;
  const { businesses, users, branches } = base;
  const active = businesses.filter((b) => statusOf(b) === 'ACTIVE').length;
  const refreshAll = () => run(async () => { await loadOverview(); toast('Platform data refreshed.', 'success'); }, 'Platform refresh failed');
  const bizUpdate = (id, patch, action, details) => run(async () => { must(await supabase.from('businesses').update(patch).eq('id', id)); await log(action, 'business', id, details); toast('Business updated.', 'success'); await loadOverview(); });

  return (
    <section id="tab-superadmin" className="tab-content space-y-6 animate-fade">
      <div className="bg-dark-900 p-5 sm:p-6 rounded-3xl border border-gold-500/30 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div><h2 className="text-base font-black text-gold-400"><i className="fa-solid fa-crown mr-2"></i>SHIDA Platform Control Center</h2><p className="text-xs text-slate-400 mt-1">Maamul ganacsiyada, subscriptions, lacagaha, users, amniga iyo caafimaadka platform-ka.</p></div>
          <button type="button" onClick={refreshAll} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold hover:bg-white/10"><i className="fa-solid fa-rotate mr-1"></i>Refresh All</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[['Active Businesses', active, 'text-emerald-400', 'pc-active-businesses'], ['Suspended / Expired', businesses.length - active, 'text-rose-400', 'pc-suspended-businesses'], ['Total Users', users.length, 'text-sky-400', 'pc-total-users'], ['Branches', branches.length, 'text-amber-300', 'pc-total-branches']].map(([l, v, c, id]) => <div key={l} className="bg-dark-950 border border-white/5 rounded-2xl p-4"><span className="text-[11px] text-slate-400">{l}</span><div id={id} className={`text-2xl font-black mt-1 ${c}`}>{v}</div></div>)}
        </div>
        <div className="flex flex-wrap gap-2" id="pc-tabs">{TABS.map((t) => <button key={t} type="button" data-pc-tab={t} onClick={() => setTab(t)} className={`pc-tab ${tab === t ? 'active' : ''}`}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
        {support && (
          <div id="platform-support-banner" style={{ display: 'flex' }} className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex flex-wrap justify-between items-center gap-2">
            <span><i className="fa-solid fa-user-shield mr-1"></i>Support Access active for <b>{businesses.find((b) => b.id === support.session.business_id)?.name || support.session.business_id}</b> until {new Date(support.session.expires_at).toLocaleString()}. Tenant writes are blocked.</span>
            <button onClick={() => run(async () => { must(await supabase.rpc('end_platform_support_session', { p_session_id: support.session.id, p_reason: 'ended_by_super_admin' })); await log('support_workspace_exited', 'business', support.session.business_id, { session_id: support.session.id }); await exitSupport(); toast('Support session ended. Normal Super Admin context restored.', 'success'); loadSupport(); }, 'Could not end support')} className="pc-btn">End Support</button>
          </div>
        )}

        {tab === 'overview' && (
          <div id="pc-view-overview" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel title="Subscription revenue (paid)"><div id="pc-revenue" className="text-lg font-black text-gold-300">{overview.revenue}</div></Panel>
            <Panel title="Platform commission"><div id="pc-commission" className="text-lg font-black text-emerald-300">{overview.fee}</div></Panel>
            <Panel title="Expiring within 7 days"><div id="pc-expiry-alerts" className="text-xs">{overview.alerts.length ? overview.alerts.map((x) => <div key={x.b.id} className="flex justify-between gap-3 border-b border-white/5 py-2"><span>{x.b.name}</span><b className={x.days <= 1 ? 'text-rose-400' : 'text-amber-300'}>{x.days === 0 ? 'Expires today' : `${x.days} day(s) left`}</b></div>) : 'No businesses expire within the next 7 days.'}</div></Panel>
            <div className="lg:col-span-3 flex flex-wrap gap-2">{[['businesses', 'Manage businesses'], ['billing', 'Record payment'], ['support', 'Support access'], ['audit', 'Audit log']].map(([t, l]) => <button key={t} onClick={() => setTab(t)} className="pc-btn">{l}</button>)}</div>
          </div>
        )}

        {tab === 'businesses' && <BusinessesTab {...{ businesses, users, branches, run, toast, loadBase, loadOverview, bizUpdate, setSuspend, setTab }} />}
        {tab === 'billing' && <BillingTab {...{ businesses, billing, run, log, toast, loadBilling, loadOverview }} />}
        {tab === 'users' && <UsersTab {...{ businesses, users, branches, perms, run, toast, loadBase }} />}
        {tab === 'support' && (
          <SupportTab businesses={businesses} rows={supportRows} active={support} onStart={(businessId, reason) => run(async () => {
            if (support) throw new Error('End the existing Support session first.');
            if (reason.length < 8) throw new Error('Enter a clear reason (at least 8 characters).');
            const data = must(await supabase.rpc('start_platform_support_session', { p_business_id: businessId, p_reason: reason }));
            if (!data?.session_id) throw new Error('Support session did not return a session ID.');
            const rec = must(await supabase.from('platform_support_sessions').select('*').eq('id', data.session_id).single());
            await log('support_workspace_entered', 'business', businessId, { session_id: rec.id, reason, read_only: true });
            await enterSupport(rec);
            toast('Support Access started. Tenant writes are blocked until this session ends.', 'success');
            goTo('dashboard');
          }, 'Could not start support')} />
        )}
        {tab === 'health' && <HealthTab health={health} usage={usage} onRefresh={() => loadUsage(true)} onSave={(value) => run(async () => { must(await supabase.from('platform_settings').upsert({ key: 'usage_monitor_config', value, updated_by: user.id }, { onConflict: 'key' })); await log('usage_monitor_config_updated', 'platform', 'usage_monitor', value); toast('Usage monitor settings saved.', 'success'); loadUsage(false); })} />}
        {tab === 'audit' && (
          <div id="pc-view-audit"><Panel title="Audit log (latest 100)" actions={<button onClick={() => run(loadAudit)} className="pc-btn">Reload</button>}>
            <Tbl head={['Time', 'Action', 'Target', 'Details']} rows={audit.length} empty="No audit entries yet.">{audit.map((x) => <tr key={x.id}><td className="p-2">{new Date(x.created_at).toLocaleString()}</td><td className="p-2">{x.action}</td><td className="p-2">{x.target_type} {x.target_id}</td><td className="p-2 font-mono text-[10px] break-all">{JSON.stringify(x.details || {})}</td></tr>)}</Tbl>
          </Panel></div>
        )}
        {tab === 'settings' && settings && (
          <form id="pc-view-settings" className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
            const percent = Number(settings.commission); if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('Commission must be between 0 and 100%.');
            const items = [{ key: 'platform_identity', value: { name: settings.name.trim() || 'SHIDA POS', currency: settings.currency } }, { key: 'platform_commission', value: { percent, currency: settings.currency } }, { key: 'maintenance_mode', value: { enabled: settings.maintenance, message: settings.message.trim() } }];
            for (const x of items) must(await supabase.from('platform_settings').upsert({ ...x, updated_by: user.id }, { onConflict: 'key' }));
            await log('platform_settings_updated', 'platform', 'settings', { commission_percent: percent, maintenance_mode: settings.maintenance });
            toast('Platform settings saved. Maintenance flag is stored but does not yet block logins.', 'success');
          }); }}>
            <label className="text-slate-400">Platform name<input value={settings.name} onChange={(e) => setSettings((s) => ({ ...s, name: e.target.value }))} className={inp} /></label>
            <label className="text-slate-400">Commission %<input type="number" min="0" max="100" step="any" value={settings.commission} onChange={(e) => setSettings((s) => ({ ...s, commission: e.target.value }))} className={inp} /></label>
            <label className="text-slate-400">Currency<select value={settings.currency} onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="text-slate-400">Maintenance notice<input value={settings.message} placeholder="Optional notice" onChange={(e) => setSettings((s) => ({ ...s, message: e.target.value }))} className={inp} /></label>
            <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={settings.maintenance} onChange={(e) => setSettings((s) => ({ ...s, maintenance: e.target.checked }))} /> Maintenance mode</label>
            <div className="flex gap-2 sm:col-span-2"><button className="pc-btn gold-gradient text-black font-extrabold">Save settings</button><button type="button" onClick={() => goTo('whatsapp-settings')} className="pc-btn"><i className="fa-brands fa-whatsapp mr-1"></i>WhatsApp numbers</button></div>
          </form>
        )}
      </div>

      {suspend && (
        <Modal id="suspension-msg-modal" onClose={() => setSuspend(null)}>
          <ModalHeader title="Suspend business" subtitle={suspend.name} onClose={() => setSuspend(null)} />
          <textarea id="suspend-custom-msg" rows="4" value={suspend.msg} onChange={(e) => setSuspend((s) => ({ ...s, msg: e.target.value }))} className="w-full bg-dark-950 border border-white/10 rounded-xl p-3 text-xs" />
          <div className="flex gap-2"><button onClick={() => setSuspend(null)} className="flex-1 bg-white/5 py-2.5 rounded-xl font-bold text-xs">Cancel</button><button onClick={() => { const s = suspend; setSuspend(null); bizUpdate(s.id, { is_active: false, custom_suspension_msg: s.msg.trim() }, 'business_suspended', { message: s.msg.trim() }); }} className="flex-1 bg-rose-600 py-2.5 rounded-xl font-bold text-xs">Suspend</button></div>
        </Modal>
      )}
    </section>
  );
}

function BusinessesTab({ businesses, users, branches, run, toast, loadBase, loadOverview, bizUpdate, setSuspend, setTab }) {
  const [nb, setNb] = useState({ name: '', base: 'USD', branch: '', branchCur: 'USD', currencies: ['USD'], rate: '11600' });
  const [nr, setNr] = useState({ business: '', name: '', code: '', currency: 'USD', address: '', phone: '', rate: '11600', gbp: '1.3366', currencies: ['USD'] });
  const biz = nr.business || businesses[0]?.id || '';
  const withCur = (list, c) => (list.includes(c) ? list : [...list, c]);
  return (
    <div id="pc-view-businesses" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Create business">
          <form id="pc-create-business-form" className="grid grid-cols-2 gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
            must(await supabase.rpc('platform_create_business', { p_name: nb.name.trim(), p_base_currency: nb.base, p_initial_branch_name: nb.branch.trim(), p_branch_currency: nb.branchCur, p_allowed_currencies: withCur(nb.currencies, nb.branchCur), p_exchange_rate: Number(nb.rate) }));
            setNb({ name: '', base: 'USD', branch: '', branchCur: 'USD', currencies: ['USD'], rate: '11600' }); toast('Business iyo initial branch waa la abuuray.', 'success'); await loadOverview();
          }, 'Business creation failed'); }}>
            <input required placeholder="Business name" value={nb.name} onChange={(e) => setNb({ ...nb, name: e.target.value })} className={`${inp} col-span-2`} />
            <label className="text-slate-400">Base currency<select value={nb.base} onChange={(e) => setNb({ ...nb, base: e.target.value })} className={inp}><option>USD</option><option>SLSH</option></select></label>
            <input required placeholder="Initial branch name" value={nb.branch} onChange={(e) => setNb({ ...nb, branch: e.target.value })} className={inp} />
            <label className="text-slate-400">Branch currency<select value={nb.branchCur} onChange={(e) => setNb({ ...nb, branchCur: e.target.value, currencies: withCur(nb.currencies, e.target.value) })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="text-slate-400">Allowed currencies<select multiple value={nb.currencies} onChange={(e) => setNb({ ...nb, currencies: pick(e) })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="text-slate-400">USD to SLSH rate<input type="number" value={nb.rate} onChange={(e) => setNb({ ...nb, rate: e.target.value })} className={inp} /></label>
            <button className="pc-btn col-span-2 gold-gradient text-black font-extrabold">Create business</button>
          </form>
        </Panel>
        <Panel title="Create branch">
          <form id="pc-create-branch-form" className="grid grid-cols-2 gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
            must(await supabase.rpc('platform_create_branch', { p_business_id: biz, p_name: nr.name.trim(), p_code: nr.code.trim() || null, p_address: nr.address.trim() || null, p_phone: nr.phone.trim() || null, p_base_currency: nr.currency, p_allowed_currencies: withCur(nr.currencies, nr.currency), p_usd_to_slsh_rate: Number(nr.rate || 11600), p_gbp_to_usd_rate: Number(nr.gbp || 1.3366) }));
            setNr({ ...nr, name: '', code: '', address: '', phone: '' }); toast('Branch cusub waa la abuuray.', 'success'); await loadOverview();
          }, 'Branch creation failed'); }}>
            <select value={biz} onChange={(e) => setNr({ ...nr, business: e.target.value })} className={`${inp} col-span-2`}>{businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            <input required placeholder="Branch name" value={nr.name} onChange={(e) => setNr({ ...nr, name: e.target.value })} className={inp} />
            <input placeholder="Branch code (optional)" value={nr.code} onChange={(e) => setNr({ ...nr, code: e.target.value })} className={inp} />
            <label className="text-slate-400">Base currency<select value={nr.currency} onChange={(e) => setNr({ ...nr, currency: e.target.value, currencies: withCur(nr.currencies, e.target.value) })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="text-slate-400">Allowed<select multiple value={nr.currencies} onChange={(e) => setNr({ ...nr, currencies: pick(e) })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <input placeholder="Address (optional)" value={nr.address} onChange={(e) => setNr({ ...nr, address: e.target.value })} className={inp} />
            <input placeholder="Phone (optional)" value={nr.phone} onChange={(e) => setNr({ ...nr, phone: e.target.value })} className={inp} />
            <label className="text-slate-400">USD→SLSH<input type="number" value={nr.rate} onChange={(e) => setNr({ ...nr, rate: e.target.value })} className={inp} /></label>
            <label className="text-slate-400">GBP→USD<input type="number" step="any" value={nr.gbp} onChange={(e) => setNr({ ...nr, gbp: e.target.value })} className={inp} /></label>
            <button className="pc-btn col-span-2 gold-gradient text-black font-extrabold">Create branch</button>
          </form>
        </Panel>
      </div>
      <Panel title="Branch directory" actions={<button onClick={() => run(loadBase)} className="pc-btn">Reload</button>}>
        <div id="pc-branch-directory" className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {businesses.map((b) => { const list = branches.filter((x) => x.business_id === b.id); return (
            <div key={b.id} className="rounded-xl border border-white/10 p-3"><div className="font-bold text-xs mb-2">{b.name} <span className="text-slate-500">({list.length})</span></div>
              {list.map((x) => <div key={x.id} className="flex items-center justify-between gap-2 border-t border-white/5 py-2"><div><div className="text-xs font-semibold">{x.name}</div><div className="text-[10px] text-slate-500">{x.code} · {x.base_currency || 'USD'}</div></div>
                <button className="pc-btn" onClick={() => run(async () => { must(await supabase.from('branches').update({ is_active: x.is_active === false }).eq('id', x.id)); toast(x.is_active === false ? 'Branch activated.' : 'Branch suspended.', 'success'); await loadBase(); }, 'Branch update failed')}>{x.is_active === false ? 'Activate' : 'Suspend'}</button></div>)}
              {!list.length && <div className="text-[10px] text-slate-500">No branches.</div>}
            </div>
          ); })}
        </div>
      </Panel>
      <Panel title="Businesses">
        <Tbl head={['Business', 'Created', 'Expiry', 'Users', 'Branches', 'Status', 'Actions']} rows={businesses.length} empty="No businesses registered.">
          {businesses.map((b) => { const st = statusOf(b); return (
            <tr key={b.id} className="border-b border-white/5">
              <td className="p-2"><b>{b.name}</b><small className="block text-slate-500 font-mono">{b.id}</small></td>
              <td className="p-2">{b.created_at ? new Date(b.created_at).toISOString().slice(0, 10) : '—'}</td>
              <td className="p-2"><input type="date" defaultValue={b.expiry_date || ''} onChange={(e) => e.target.value && bizUpdate(b.id, { expiry_date: e.target.value }, 'business_expiry_updated', { expiry_date: e.target.value })} className="bg-dark-900 border border-white/10 rounded-lg px-2 py-1 text-xs" /></td>
              <td className="p-2">{users.filter((x) => x.business_id === b.id).length}</td>
              <td className="p-2">{branches.filter((x) => x.business_id === b.id).length}</td>
              <td className="p-2"><b className={st === 'ACTIVE' ? 'text-emerald-400' : 'text-rose-400'}>{st}</b></td>
              <td className="p-2 whitespace-nowrap space-x-1">
                {st === 'ACTIVE' ? <button onClick={() => setSuspend({ id: b.id, name: b.name, msg: 'Account suspended due to unpaid subscription or expiry. Please contact SHIDA Support.' })} className="px-3 py-1.5 bg-rose-600 font-bold rounded-xl">Suspend / Xir</button>
                  : <button onClick={() => bizUpdate(b.id, { is_active: true, custom_suspension_msg: null }, 'business_activated', {})} className="px-3 py-1.5 bg-emerald-600 font-bold rounded-xl">Activate / Fur</button>}
                <button className="pc-btn" onClick={() => setTab('support')}>Support</button>
              </td>
            </tr>
          ); })}
        </Tbl>
      </Panel>
    </div>
  );
}

function BillingTab({ businesses, billing, run, log, toast, loadBilling, loadOverview }) {
  const [plan, setPlan] = useState({ name: '', days: '', price: '', currency: 'USD' });
  const activePlans = billing.plans.filter((p) => p.is_active);
  const [pay, setPay] = useState({ business: '', plan: '', amount: '', currency: 'USD', method: 'Cash', reference: '' });
  const bid = pay.business || businesses[0]?.id || ''; const pid = pay.plan || activePlans[0]?.id || '';
  return (
    <div id="pc-view-billing" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Panel title="Subscription plans">
        <form id="pc-plan-form" className="grid grid-cols-2 gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
          const row = { name: plan.name.trim(), duration_days: Number(plan.days), price: Number(plan.price), currency: plan.currency, is_active: true };
          if (!row.name || !Number.isInteger(row.duration_days) || row.duration_days < 1 || !Number.isFinite(row.price) || row.price < 0) throw new Error('Enter valid plan details.');
          must(await supabase.from('platform_subscription_plans').upsert(row, { onConflict: 'name' })); await log('subscription_plan_saved', 'subscription_plan', row.name, row);
          setPlan({ name: '', days: '', price: '', currency: 'USD' }); toast('Subscription plan saved.', 'success'); await loadBilling();
        }); }}>
          <input placeholder="Plan name" value={plan.name} onChange={(e) => setPlan({ ...plan, name: e.target.value })} className={inp} />
          <input type="number" placeholder="Duration days" value={plan.days} onChange={(e) => setPlan({ ...plan, days: e.target.value })} className={inp} />
          <input type="number" step="any" placeholder="Price" value={plan.price} onChange={(e) => setPlan({ ...plan, price: e.target.value })} className={inp} />
          <select value={plan.currency} onChange={(e) => setPlan({ ...plan, currency: e.target.value })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select>
          <button className="pc-btn col-span-2">Save plan</button>
        </form>
        <Tbl head={['Plan', 'Days', 'Price', 'Currency', 'Status']} rows={billing.plans.length} empty="No plans configured.">{billing.plans.map((x) => <tr key={x.id}><td className="p-2">{x.name}</td><td className="p-2">{x.duration_days}</td><td className="p-2">{money(x.price, x.currency)}</td><td className="p-2">{x.currency}</td><td className="p-2">{x.is_active ? 'Active' : 'Inactive'}</td></tr>)}</Tbl>
      </Panel>
      <Panel title="Record subscription payment">
        <form className="grid grid-cols-2 gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
          const amount = Number(pay.amount); if (!bid || !pid || !(amount > 0)) throw new Error('Select a business, plan and valid payment amount.');
          const data = must(await supabase.rpc('record_platform_subscription_payment', { p_business_id: bid, p_plan_id: pid, p_amount: amount, p_currency: pay.currency, p_payment_method: pay.method, p_reference: pay.reference.trim() || null }));
          setPay({ ...pay, amount: '', reference: '' }); toast(`Payment saved. Subscription extended to ${data?.new_expiry_date}.`, 'success'); await loadOverview(); await loadBilling();
        }, 'Payment save failed'); }}>
          <select value={bid} onChange={(e) => setPay({ ...pay, business: e.target.value })} className={`${inp} col-span-2`}>{businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={pid} onChange={(e) => setPay({ ...pay, plan: e.target.value })} className={`${inp} col-span-2`}>{activePlans.length ? activePlans.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.duration_days} days · {money(x.price, x.currency)}</option>) : <option value="">Create a plan first</option>}</select>
          <input type="number" step="any" placeholder="Amount" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} className={inp} />
          <select value={pay.currency} onChange={(e) => setPay({ ...pay, currency: e.target.value })} className={inp}>{CURS.map((c) => <option key={c}>{c}</option>)}</select>
          <select value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} className={inp}>{['Cash', 'Bank', 'ZAAD', 'eDahab', 'Card', 'Other'].map((m) => <option key={m}>{m}</option>)}</select>
          <input placeholder="Payment reference (optional)" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} className={inp} />
          <button className="pc-btn col-span-2 gold-gradient text-black font-extrabold">Record payment</button>
        </form>
        <Tbl head={['Date', 'Business', 'Amount', 'Fee', 'Status', 'Ref']} rows={billing.payments.length} empty="No subscription payments have been recorded.">{billing.payments.map((x) => <tr key={x.id}><td className="p-2">{x.created_at ? new Date(x.created_at).toLocaleString() : '—'}</td><td className="p-2">{businesses.find((b) => b.id === x.business_id)?.name || x.business_id}</td><td className="p-2">{money(x.amount, x.currency)}</td><td className="p-2">{money(x.platform_fee_amount, x.currency)}</td><td className="p-2">{x.status}</td><td className="p-2">{x.reference || '—'}</td></tr>)}</Tbl>
      </Panel>
    </div>
  );
}

function UsersTab({ businesses, users, branches, perms, run, toast, loadBase }) {
  const [f, setF] = useState({ name: '', email: '', business: '', role: 'Cashier', branches: [], all: true, grid: Object.fromEntries(Object.entries(MODULES).map(([m, acts]) => [m, Object.fromEntries(acts.map((a) => [a, true]))])) });
  const bid = f.business || businesses[0]?.id || '';
  const bizBranches = branches.filter((b) => b.business_id === bid && b.is_active !== false);
  const selected = f.branches.length ? f.branches : bizBranches.slice(0, 1).map((b) => b.id);
  const access = useMemo(() => Object.fromEntries(users.map((u) => { const a = perms.filter((p) => p.user_id === u.id); return [u.id, { names: a.length ? a.map((p) => branches.find((b) => b.id === p.branch_id)?.name || 'Unknown').join(', ') : branches.find((b) => b.id === u.branch_id)?.name || '—', label: a.some((p) => p.permissions?.all === true) ? 'All permissions' : a.length ? 'Custom permissions' : 'Legacy role access' }]; })), [users, perms, branches]);
  return (
    <div id="pc-view-users" className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      <div className="lg:col-span-2"><Panel title="Invite user">
        <form id="pc-create-user-form" className="space-y-2 text-xs" onSubmit={(e) => { e.preventDefault(); run(async () => {
          if (!selected.length) throw new Error('Dooro ugu yaraan hal branch.');
          const permissions = f.all ? { all: true } : Object.fromEntries(Object.entries(f.grid).map(([m, a]) => [m, Object.fromEntries(Object.entries(a).filter(([, v]) => v))]).filter(([, a]) => Object.keys(a).length));
          const payload = { full_name: f.name.trim(), email: f.email.trim(), business_id: bid, role: f.role, branch_ids: selected, permissions };
          const { data, error } = await supabase.functions.invoke('platform-user-admin', { body: payload }); if (error) throw error; if (data?.error) throw new Error(data.error);
          toast(`Invitation waa la diray: ${payload.email}`, 'success'); setF((s) => ({ ...s, name: '', email: '', branches: [], all: true })); await loadBase();
        }, 'User creation failed'); }}>
          <input required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inp} />
          <input required type="email" placeholder="Email address" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inp} />
          <select value={bid} onChange={(e) => setF({ ...f, business: e.target.value, branches: [] })} className={inp}>{businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} className={inp}>{['Cashier', 'Inventory Staff', 'Admin'].map((r) => <option key={r}>{r}</option>)}</select>
          <div className="space-y-1">{bizBranches.map((b) => <label key={b.id} className="flex items-center gap-2 rounded-lg border border-white/10 p-2"><input type="checkbox" checked={selected.includes(b.id)} onChange={(e) => setF({ ...f, branches: e.target.checked ? [...selected, b.id] : selected.filter((x) => x !== b.id) })} /> {b.name} <small className="text-slate-500">{b.code}</small></label>)}{!bizBranches.length && <span className="text-rose-300">This business has no active branches.</span>}</div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.all} onChange={(e) => setF({ ...f, all: e.target.checked })} /> All permissions</label>
          {!f.all && <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto">{Object.entries(MODULES).map(([m, acts]) => <div key={m} className="rounded-lg border border-white/10 p-2"><div className="font-bold mb-1">{MODULE_LABELS[m]}</div><div className="flex flex-wrap gap-x-3">{acts.map((a) => <label key={a} className="inline-flex items-center gap-1 text-[10px]"><input type="checkbox" checked={!!f.grid[m][a]} onChange={(e) => setF((s) => ({ ...s, grid: { ...s.grid, [m]: { ...s.grid[m], [a]: e.target.checked } } }))} /> {a}</label>)}</div></div>)}</div>}
          <button className="pc-btn w-full gold-gradient text-black font-extrabold">Send invitation</button>
        </form>
      </Panel></div>
      <div className="lg:col-span-3"><Panel title={`Users (${users.length})`}>
        <Tbl head={['Name', 'Email', 'Role', 'Business', 'Branches', 'Access']} rows={users.length} empty="No users.">{users.map((u) => <tr key={u.id}><td className="p-2">{u.full_name || '—'}</td><td className="p-2">{u.email || '—'}</td><td className="p-2">{u.role}</td><td className="p-2">{businesses.find((b) => b.id === u.business_id)?.name || 'Platform'}</td><td className="p-2">{access[u.id]?.names}</td><td className="p-2">{access[u.id]?.label}</td></tr>)}</Tbl>
      </Panel></div>
    </div>
  );
}

function SupportTab({ businesses, rows, active, onStart }) {
  const [biz, setBiz] = useState(''); const [reason, setReason] = useState('');
  const bid = biz || businesses[0]?.id || '';
  return (
    <div id="pc-view-support" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Panel title="Start audited support access">
        <form className="space-y-2 text-xs" onSubmit={(e) => { e.preventDefault(); onStart(bid, reason.trim()); setReason(''); }}>
          <select value={bid} onChange={(e) => setBiz(e.target.value)} className={inp}>{businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for support access (required)" className={inp} />
          <button disabled={!!active} className="pc-btn w-full">Start read-only session</button>
          <p id="pc-support-status" className="text-slate-400">{active ? `Support session active until ${new Date(active.session.expires_at).toLocaleString()}. Read-only database guard is on.` : 'No active support session.'}</p>
        </form>
      </Panel>
      <Panel title="Recent sessions">
        <Tbl head={['Business', 'Reason', 'Started', 'Expires', 'Status']} rows={rows.length} empty="No support sessions yet.">{rows.map((x) => <tr key={x.id}><td className="p-2">{businesses.find((b) => b.id === x.business_id)?.name || x.business_id}</td><td className="p-2">{x.reason}</td><td className="p-2">{new Date(x.started_at).toLocaleString()}</td><td className="p-2">{new Date(x.expires_at).toLocaleString()}</td><td className="p-2">{x.ended_at ? 'Ended' : new Date(x.expires_at) < new Date() ? 'Expired' : 'Active'}</td></tr>)}</Tbl>
      </Panel>
    </div>
  );
}

function HealthTab({ health, usage, onRefresh, onSave }) {
  const cfg = usage.config || {}; const latest = usage.history[0] || null;
  const limit = Math.max(0.1, Number(cfg.egress_limit_gb || 5)); const target = Math.max(1, Number(cfg.daily_target_mb || 40));
  const official = cfg.official_egress_gb == null || cfg.official_egress_gb === '' ? null : Number(cfg.official_egress_gb);
  const [form, setForm] = useState(null);
  useEffect(() => { setForm({ limit: String(limit), target: String(target), official: official == null ? '' : String(official), cached: cfg.official_cached_egress_gb == null ? '' : String(cfg.official_cached_egress_gb) }); }, [usage.config]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = official == null ? 0 : Math.min(100, Math.max(0, (official / limit) * 100));
  return (
    <div id="pc-view-health" className="space-y-4">
      <Panel title="Health checks"><div id="pc-health-results" className="text-xs">{health.map((x) => <div key={x[0]} className="flex flex-wrap justify-between gap-2 border-b border-white/5 py-2"><b>{x[0]}</b><span className={x[2] === 'success' ? 'text-emerald-400' : 'text-rose-400'}>{x[1]}</span><p className="w-full text-slate-400">{x[3]}</p></div>)}</div></Panel>
      <Panel title="Usage monitor" actions={<button id="pc-usage-refresh" onClick={onRefresh} className="pc-btn">↻ Refresh Usage Now</button>}>
        <p id="pc-usage-status" className="text-[11px] text-slate-400">{usage.status || (latest ? `Last measured: ${new Date(latest.collected_at).toLocaleString()}` : 'No snapshots yet. Click Refresh Usage Now.')}</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {[['Official egress', official == null ? 'Not entered' : `${official.toFixed(3)} GB`], ['Remaining', official == null ? '—' : `${Math.max(0, limit - official).toFixed(3)} GB`], ['Database', latest ? bytes(latest.database_size_bytes) : '—'], ['Storage', latest ? `${bytes(latest.storage_size_bytes)} · ${count(latest.storage_object_count)} objects` : '—'], ['Storage egress 24h (est.)', latest ? bytes(latest.storage_egress_estimated_bytes_24h) : 'Not measured'], ['API requests 24h', latest ? count(latest.api_requests_24h) : 'Not measured'], ['Storage GET 24h', latest ? count(latest.storage_requests_24h) : '—'], ['Limit', `${limit.toFixed(2)} GB · target ${target} MB/day`]].map(([l, v]) => <div key={l} className="bg-dark-900 rounded-xl p-2.5 border border-white/5"><div className="text-[10px] text-slate-400">{l}</div><div className="font-bold">{v}</div></div>)}
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div id="pc-usage-progress" className={`h-full rounded-full ${pct >= 95 ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${pct}%` }}></div></div>
        <p id="pc-usage-percent" className="text-[10px] text-slate-400">{official == null ? 'Official usage not entered' : `${((official / limit) * 100).toFixed(1)}% of configured limit`}</p>
        {form && <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 text-xs items-end">
          {[['limit', 'Egress limit GB'], ['target', 'Daily target MB'], ['official', 'Official egress GB'], ['cached', 'Cached egress GB']].map(([k, l]) => <label key={k} className="text-slate-400">{l}<input type="number" step="any" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={inp} /></label>)}
          <button onClick={() => {
            const lim = Number(form.limit); const tg = Number(form.target); const of = form.official === '' ? null : Number(form.official); const ca = form.cached === '' ? null : Number(form.cached);
            if (!(lim > 0) || !(tg > 0) || (of != null && !(of >= 0)) || (ca != null && !(ca >= 0))) return;
            onSave({ egress_limit_gb: lim, daily_target_mb: tg, official_egress_gb: of, official_cached_egress_gb: ca, warning_percentages: [70, 85, 95], timezone: 'Africa/Mogadishu' });
          }} className="pc-btn">Save</button>
        </div>}
        <p id="pc-usage-setup-note" className="text-[10px] text-slate-500">{usage.logs ? 'Storage request logs are connected. The 24-hour storage transfer is an estimate based on object size × GET request count; it is not the complete billed egress.' : `${usage.logsError || 'Storage request analytics are not configured.'} To enable: create a fine-grained Supabase access token with Analytics Logs Read and add it as the SUPABASE_ACCESS_TOKEN Edge Function secret. Never paste the token into the app or chat.`}</p>
        <Tbl head={['Collected', 'Database', 'Storage', 'Storage egress 24h', 'API requests 24h']} rows={usage.history.length} empty="No usage snapshots yet. Click Refresh Usage Now.">{usage.history.map((x, i) => <tr key={x.id || i}><td className="p-2">{new Date(x.collected_at).toLocaleString()}</td><td className="p-2">{bytes(x.database_size_bytes)}</td><td className="p-2">{bytes(x.storage_size_bytes)}</td><td className="p-2">{bytes(x.storage_egress_estimated_bytes_24h)}</td><td className="p-2">{count(x.api_requests_24h)}</td></tr>)}</Tbl>
      </Panel>
    </div>
  );
}
