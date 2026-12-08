// Session: signed-in user, business branches, active branch, shared branch shift and UI prefs.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, must, rpc } from '../lib/supabase';
import { playBeep } from '../lib/sound';

const SessionCtx = createContext(null);
const BRANCH_COLS = 'id,business_id,name,code,base_currency,allowed_currencies,usd_to_slsh_rate,gbp_to_usd_rate,rate_updated_at';

function mapShift(row) {
  return row ? { shiftType: row.shift_type || 'Daily', employeeId: row.employee_id, employeeName: row.employee_name, openedAt: row.opened_at, shiftId: row.id } : null;
}

export function SessionProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [branches, setBranches] = useState([]);
  const [activeShift, setActiveShift] = useState(null);
  const [theme, setTheme] = useState('dark');
  const userRef = useRef(null);
  userRef.current = user;

  // Like the original POS: a fresh page load always requires an explicit login.
  useEffect(() => {
    supabase.auth.signOut({ scope: 'local' }).catch(() => {}).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    document.body.classList.toggle('light-theme', theme === 'light');
  }, [theme]);

  const branch = useMemo(() => branches.find((b) => b.id === user?.branch_id) || null, [branches, user?.branch_id]);

  const loadShift = useCallback(async (u = userRef.current) => {
    if (!u?.business_id || !u?.branch_id) { setActiveShift(null); return null; }
    const row = must(await supabase.from('active_shifts').select('*').eq('business_id', u.business_id).eq('branch_id', u.branch_id).maybeSingle());
    const s = mapShift(row); setActiveShift(s); return s;
  }, []);

  const loadBranches = useCallback(async (u) => {
    const rows = must(await supabase.from('branches').select(BRANCH_COLS).eq('business_id', u.business_id).order('name', { ascending: true })) || [];
    if (!rows.length) throw new Error('No branch has been assigned to this account.');
    setBranches(rows);
    return rows;
  }, []);

  const login = useCallback(async (email, password) => {
    const auth = must(await supabase.auth.signInWithPassword({ email: email.trim(), password }));
    try {
      const profile = must(await supabase.from('profiles').select('role,business_id,branch_id,full_name').eq('id', auth.user.id).single());
      if (!profile) throw new Error('Profile not found.');
      if (profile.role !== 'SuperAdmin' && profile.business_id) {
        const biz = must(await supabase.from('businesses').select('is_active,expiry_date,custom_suspension_msg').eq('id', profile.business_id).maybeSingle());
        const expired = biz?.expiry_date ? new Date(biz.expiry_date).getTime() < Date.now() : false;
        if (biz && (biz.is_active === false || expired)) throw new Error(biz.custom_suspension_msg || 'Account suspended or monthly subscription expired. Please contact Super Admin.');
      }
      const u = { id: auth.user.id, email: auth.user.email, role: profile.role, business_id: profile.business_id, branch_id: profile.branch_id, fullName: profile.full_name || auth.user.email };
      const rows = await loadBranches(u);
      if (!rows.some((b) => b.id === u.branch_id)) {
        if (rows.length === 1) u.branch_id = rows[0].id;
        else throw new Error('Your account does not have a default branch assigned.');
      }
      const prefs = must(await supabase.from('shida_user_preferences').select('theme').eq('user_id', u.id).maybeSingle());
      setTheme(prefs?.theme === 'light' ? 'light' : 'dark');
      await loadShift(u);
      setUser(u);
      playBeep('login');
      return u;
    } catch (e) {
      await supabase.auth.signOut().catch(() => {});
      throw e;
    }
  }, [loadBranches, loadShift]);

  const logout = useCallback(async () => {
    setSupport(null);
    await supabase.auth.signOut().catch(() => {});
    setUser(null); setBranches([]); setActiveShift(null);
  }, []);

  const canManage = user?.role === 'Admin' || user?.role === 'SuperAdmin';

  // Super Admin audited support access: view another business read-only (database blocks tenant writes).
  const [support, setSupport] = useState(null); // { session, original }
  const enterSupport = useCallback(async (session) => {
    const u = userRef.current; if (!u || u.role !== 'SuperAdmin') return;
    const next = { ...u, business_id: session.business_id, branch_id: null };
    const rows = await loadBranches(next);
    next.branch_id = rows.find((b) => b.is_active !== false)?.id || rows[0].id;
    await loadShift(next);
    setSupport({ session, original: support?.original || u });
    setUser(next);
  }, [loadBranches, loadShift, support]);
  const exitSupport = useCallback(async () => {
    if (!support) return;
    const orig = support.original;
    setSupport(null);
    await loadBranches(orig).catch(() => setBranches([]));
    await loadShift(orig).catch(() => {});
    setUser(orig);
  }, [support, loadBranches, loadShift]);

  const switchBranch = useCallback(async (branchId) => {
    const u = userRef.current;
    if (!u || !canManage || branchId === u.branch_id) return;
    const next = { ...u, branch_id: branchId };
    await loadShift(next);
    setUser(next);
  }, [canManage, loadShift]);

  const refreshBranches = useCallback(async () => {
    if (userRef.current) await loadBranches(userRef.current);
  }, [loadBranches]);

  const updateRate = useCallback(async (value) => {
    if (!branch || !canManage) throw new Error('Only Admin or SuperAdmin can change branch exchange rates.');
    const type = branch.code === 'UK' ? 'GBP_USD' : 'USD_SLSH';
    const rate = Number(value);
    const valid = Number.isFinite(rate) && (type === 'GBP_USD' ? rate >= 0.5 && rate <= 3 : rate >= 100 && rate <= 1000000);
    if (!valid) throw new Error('Enter a valid exchange rate.');
    await rpc('update_branch_exchange_rate', { p_branch_id: branch.id, p_rate_type: type, p_rate: rate });
    setBranches((list) => list.map((b) => (b.id === branch.id ? { ...b, [type === 'GBP_USD' ? 'gbp_to_usd_rate' : 'usd_to_slsh_rate']: rate, rate_updated_at: new Date().toISOString() } : b)));
  }, [branch, canManage]);

  const toggleTheme = useCallback(async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    const u = userRef.current;
    if (u) {
      await supabase.from('shida_user_preferences').upsert({ user_id: u.id, business_id: u.business_id || null, theme: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    }
  }, [theme]);

  // Keep the shared branch shift in sync across cashiers and devices.
  useEffect(() => {
    if (!user?.branch_id) return undefined;
    const ch = supabase.channel(`shida-shift-${user.branch_id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'active_shifts', filter: `branch_id=eq.${user.branch_id}` }, () => { loadShift().catch(() => {}); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.branch_id, loadShift]);

  const value = { ready, user, branches, branch, activeShift, setActiveShift, loadShift, theme, toggleTheme, login, logout, switchBranch, refreshBranches, updateRate, canManage, support, enterSupport, exitSupport };
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);
