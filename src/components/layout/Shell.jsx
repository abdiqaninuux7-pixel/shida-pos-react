// App shell: sidebar navigation + header + the active page.
import { useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import { supabase } from '../../lib/supabase';
import PosPage from '../../pages/pos/PosPage';
import ComingSoon from '../../pages/ComingSoon';

export const TABS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'fa-chart-line', module: 'dashboard' },
  { key: 'pos', label: 'POS / Sales', icon: 'fa-cash-register', module: 'pos' },
  { key: 'inventory', label: 'Inventory', icon: 'fa-boxes-stacked', module: 'inventory' },
  { key: 'transfers', label: 'Stock Transfers', icon: 'fa-right-left', module: 'transfers' },
  { key: 'purchases', label: 'Purchases', icon: 'fa-truck-ramp-box', module: 'purchases' },
  { key: 'sales', label: 'Sales History', icon: 'fa-receipt', module: 'sales' },
  { key: 'closed-shifts', label: 'Closed Shifts', icon: 'fa-clock-rotate-left', module: 'sales' },
  { key: 'customers', label: 'Customers', icon: 'fa-users', module: 'customers' },
  { key: 'debts', label: 'Debts', icon: 'fa-hand-holding-dollar', module: 'debts' },
  { key: 'expenses', label: 'Expenses', icon: 'fa-wallet', module: 'expenses', hideFor: ['Cashier'] },
  { key: 'reports', label: 'Reports', icon: 'fa-chart-pie', module: 'reports' },
  { key: 'accounting', label: 'Accounting', icon: 'fa-book', module: 'reports', hideFor: ['Cashier'] },
];
export const ADMIN_TABS = [
  { key: 'superadmin', label: 'Super Admin', icon: 'fa-shield-halved', onlyFor: ['SuperAdmin'] },
  { key: 'whatsapp-settings', label: 'WhatsApp', icon: 'fa-brands fa-whatsapp', onlyFor: ['SuperAdmin'] },
];

const PAGES = { pos: PosPage };

export default function Shell() {
  const { user, branch, branches, switchBranch, canManage, updateRate, toggleTheme, theme, logout } = useSession();
  const toast = useToast();
  const [tab, setTab] = useState('pos');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [perms, setPerms] = useState(null);
  const [rateDraft, setRateDraft] = useState('');

  useEffect(() => { document.body.classList.toggle('sidebar-collapsed', collapsed); }, [collapsed]);
  useEffect(() => { document.body.classList.toggle('sidebar-mobile-open', mobileOpen); }, [mobileOpen]);

  // Optional per-branch permissions (users without a row keep their role-based access).
  useEffect(() => {
    let alive = true;
    if (!user || user.role === 'SuperAdmin') { setPerms(null); return undefined; }
    supabase.from('user_branch_permissions').select('permissions').eq('user_id', user.id).eq('branch_id', user.branch_id).maybeSingle()
      .then(({ data }) => { if (alive) setPerms(data?.permissions || null); });
    return () => { alive = false; };
  }, [user]);

  const rateIsGbp = branch?.code === 'UK';
  const rateValue = rateIsGbp ? Number(branch?.gbp_to_usd_rate || 1.3348).toFixed(4) : String(Number(branch?.usd_to_slsh_rate || 11600));
  useEffect(() => { setRateDraft(rateValue); }, [rateValue]);

  const allowed = (t) => {
    if (t.onlyFor) return t.onlyFor.includes(user.role);
    if (t.hideFor?.includes(user.role)) return false;
    if (!perms || !t.module) return true;
    return perms.all === true || perms[t.module]?.all === true || perms[t.module]?.view === true;
  };

  function go(key) { setTab(key); setMobileOpen(false); playBeep('tab'); }

  async function saveRate() {
    if (rateDraft === rateValue) return;
    try { await updateRate(rateDraft); toast(`Exchange rate updated for ${branch.name}.`, 'success'); }
    catch (e) { setRateDraft(rateValue); toast(e.message || 'Could not save exchange rate.', 'error'); }
  }

  const Page = PAGES[tab];
  const all = [...TABS, ...ADMIN_TABS];
  const current = all.find((t) => t.key === tab);

  const navBtn = (t) => (
    <button key={t.key} onClick={() => go(t.key)} className={`tab-button sidebar-nav-btn ${tab === t.key ? 'bg-gold-500 text-black shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
      <span className="sidebar-icon"><i className={t.icon.startsWith('fa-brands') ? t.icon : `fa-solid ${t.icon}`}></i></span>
      <span className="sidebar-label">{t.label}</span>
    </button>
  );

  return (
    <>
      <div id="mobile-sidebar-overlay" onClick={() => setMobileOpen(false)}></div>
      <aside id="app-sidebar" aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark shida-sidebar-logo"><i className="fa-solid fa-crown text-3xl" aria-hidden="true"></i></div>
          <div className="sidebar-brand-copy min-w-0 flex-1">
            <div className="brand-font font-black text-base tracking-wider"><span className="gold-text">SHIDA</span></div>
            <div className="text-[9px] text-slate-400 font-semibold tracking-[.15em] uppercase">POS · Workspace</div>
          </div>
          <button type="button" className="sidebar-collapse-btn hidden lg:inline-flex" onClick={() => setCollapsed((c) => !c)} title="Collapse sidebar">
            <i className={collapsed ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left'}></i>
          </button>
          <button type="button" className="sidebar-collapse-btn lg:hidden" onClick={() => setMobileOpen(false)} title="Close menu"><i className="fa-solid fa-xmark"></i></button>
        </div>
        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">{TABS.filter(allowed).map(navBtn)}</nav>
        {ADMIN_TABS.some(allowed) && <><div className="sidebar-section-label mt-4">Administration</div><nav className="sidebar-nav">{ADMIN_TABS.filter(allowed).map(navBtn)}</nav></>}
        <div className="sidebar-footer">
          <div className="flex items-center gap-2.5 rounded-xl p-2 bg-white/5 border border-white/10">
            <div className="w-8 h-8 rounded-full bg-gold-500/20 text-gold-400 flex items-center justify-center text-xs font-black">{(user.fullName || '?').slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0 sidebar-label"><div className="text-xs font-bold truncate">{user.fullName}</div><div className="text-[10px] text-slate-400">{user.role} · {branch?.name}</div></div>
          </div>
        </div>
      </aside>

      <div id="app-main">
        <header className="bg-dark-900 border-b border-white/10 sticky top-0 z-40 px-4 py-3 flex items-center justify-between shadow-xl w-full">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl border border-gold-500/40 flex items-center justify-center bg-dark-950 text-gold-400 shadow-md"><i className="fa-solid fa-crown text-sm"></i></div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base leading-tight flex items-center gap-2 brand-font">
                SHIDA <span className="gold-text">POS</span>
                <span className="text-[9px] uppercase font-bold bg-gold-500/15 text-gold-400 border border-gold-500/30 px-2 py-0.5 rounded-full">{user.role}</span>
              </h1>
              <p className="text-[10px] text-gold-400 font-semibold tracking-wider">Fashion • Beauty • Lifestyle</p>
            </div>
          </div>
          <button type="button" onClick={() => setMobileOpen(true)} className="lg:hidden inline-flex w-9 h-9 items-center justify-center rounded-xl border border-gold-500/25 bg-white/5 text-gold-300" aria-label="Open navigation"><i className="fa-solid fa-bars"></i></button>
          <div className="flex items-center space-x-2">
            <div className="flex items-center gap-2 rounded-xl border border-gold-500/25 bg-dark-850 px-2 py-1.5 text-xs">
              <i className="fa-solid fa-store text-gold-400"></i>
              <select value={user.branch_id} disabled={!canManage || branches.length < 2} onChange={(e) => switchBranch(e.target.value).then(() => toast('Branch changed. Data now shows the selected branch.', 'success')).catch((err) => toast(err.message, 'error'))} className="max-w-[115px] bg-transparent border-0 text-slate-100 text-xs font-semibold focus:outline-none" aria-label="Active branch">
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <button onClick={toggleTheme} className="bg-dark-850 hover:bg-white/10 text-gold-400 px-3 py-1.5 rounded-lg text-xs border border-white/10 transition cursor-pointer" title="Toggle Light/Dark Theme"><i className={theme === 'light' ? 'fa-solid fa-moon' : 'fa-solid fa-sun'}></i></button>
            <div className="bg-dark-850 px-2.5 py-1.5 rounded-xl border border-white/10 flex items-center gap-2 text-xs">
              <span className="text-slate-400 text-[10px] whitespace-nowrap">{rateIsGbp ? 'RATE (£1 =):' : 'RATE ($1 =):'}</span>
              <input type="number" value={rateDraft} disabled={!canManage} step={rateIsGbp ? '0.0001' : '1'} onChange={(e) => setRateDraft(e.target.value)} onBlur={saveRate} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="w-20 bg-dark-950 border border-white/10 rounded px-1.5 py-0.5 text-gold-400 font-bold text-right font-mono" title={canManage ? 'Admin can change this branch exchange rate' : 'Exchange rate is controlled by Admin'} />
              <span className="text-slate-400 text-[10px]">{rateIsGbp ? 'USD' : 'SLSH'}</span>
            </div>
            <button onClick={() => logout().then(() => toast('Logged out.', 'success'))} className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 px-3 py-1.5 rounded-lg text-xs border border-rose-500/30 transition cursor-pointer" title="Logout"><i className="fa-solid fa-right-from-bracket"></i></button>
          </div>
        </header>
        <main className="flex-1 p-3 sm:p-5 max-w-[1650px] w-full mx-auto pb-20 xl:pb-6">
          {Page ? <Page key={`${tab}-${user.branch_id}`} /> : <ComingSoon title={current?.label || tab} />}
        </main>
      </div>
    </>
  );
}
