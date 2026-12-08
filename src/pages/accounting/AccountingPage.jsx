// Read-only accounting workspace over the accounting_* views: overview, chart of accounts, journals, ledger, trial balance, P&L, balance sheet, cash.
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { supabase } from '../../lib/supabase';

const num = (v) => Number(v || 0);
const fmt = (v, c) => `${c === 'SLSH' ? 'SLSH ' : ''}${num(v).toLocaleString('en-US', { minimumFractionDigits: c === 'SLSH' ? 0 : 2, maximumFractionDigits: 2 })}${c === 'GBP' ? ' GBP' : c === 'USD' ? ' USD' : ''}`;
const VIEWS = [['overview', 'Overview', 'fa-gauge'], ['coa', 'Chart of Accounts', 'fa-list-check'], ['journals', 'Journals', 'fa-book-open'], ['ledger', 'General Ledger', 'fa-book'], ['trial', 'Trial Balance', 'fa-scale-balanced'], ['pl', 'Profit & Loss', 'fa-chart-line'], ['bs', 'Balance Sheet', 'fa-landmark'], ['cash', 'Cash Movements', 'fa-money-bill-transfer']];
const SOURCES = { accounts: 'accounting_accounts', journals: 'accounting_journals', ledger: 'accounting_general_ledger', trial: 'accounting_trial_balance', pl: 'accounting_profit_and_loss', bs: 'accounting_balance_sheet', cash: 'accounting_cash_movements' };

function Table({ rows, cols, empty = 'No records found for this branch.' }) {
  if (!rows?.length) return <div className="p-6 text-center acct-muted text-xs">{empty}</div>;
  return (
    <div className="overflow-x-auto"><table className="acct-table"><thead><tr>{cols.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={r.id || i}>{cols.map((c) => <td key={c.label}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody></table></div>
  );
}

export default function AccountingPage() {
  const { user, branches, canManage } = useSession();
  const allowed = canManage ? branches : branches.filter((b) => b.id === user.branch_id);
  const [branchId, setBranchId] = useState(user.branch_id);
  const [view, setView] = useState('overview');
  const [state, setState] = useState(null);
  const [status, setStatus] = useState({ msg: '', bad: false });
  const branch = allowed.find((b) => b.id === branchId) || allowed[0];
  const c = branch?.base_currency || 'USD';

  const load = useCallback(async () => {
    if (!branch) { setStatus({ msg: 'No branch access is available for this account.', bad: true }); return; }
    setStatus({ msg: 'Loading accounting data…', bad: false });
    try {
      const entries = await Promise.all(Object.entries(SOURCES).map(async ([k, table]) => {
        let q = supabase.from(table).select('*').eq('business_id', user.business_id);
        if (k !== 'accounts') q = q.eq('branch_id', branch.id);
        if (['journals', 'ledger', 'cash'].includes(k)) q = q.order('entry_date', { ascending: false }).limit(250);
        const { data, error } = await q; if (error) throw new Error(`${table}: ${error.message}`);
        return [k, data || []];
      }));
      const s = Object.fromEntries(entries);
      setState(s); setStatus({ msg: `Loaded ${s.accounts.length} accounts and ${s.journals.length} journal entries for ${branch.name}.`, bad: false });
    } catch (e) { setStatus({ msg: e.message || 'Could not load accounting data.', bad: true }); }
  }, [user.business_id, branch]);
  useEffect(() => { load(); }, [load]);

  const s = state || { accounts: [], journals: [], ledger: [], trial: [], pl: [], bs: [], cash: [] };
  const debit = s.trial.reduce((a, r) => a + num(r.debit_base), 0); const credit = s.trial.reduce((a, r) => a + num(r.credit_base), 0);
  const net = s.pl.reduce((a, r) => a + num(r.revenue_base), 0) - s.pl.reduce((a, r) => a + num(r.expense_base), 0);
  const journalCols = [{ label: 'Date', key: 'entry_date' }, { label: 'Entry #', key: 'entry_number' }, { label: 'Description', key: 'description' }, { label: 'Source', key: 'source_type' }, { label: 'Status', render: (r) => <span className={`font-bold ${r.status === 'posted' ? 'text-emerald-400' : 'text-amber-300'}`}>{r.status}</span> }, { label: 'Debit', render: (r) => fmt(r.total_debit_base, c) }];
  const acct = (r) => `${r.account_code} · ${r.account_name}`;

  return (
    <section id="tab-accounting" className="tab-content space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <div><h2 className="text-sm font-bold"><i className="fa-solid fa-calculator text-gold-500"></i> Accounting</h2><p id="acct-branch-meta" className="text-[10px] text-slate-400">{branch ? `${branch.name} · Base currency: ${c} · Accepted: ${(branch.allowed_currencies || []).join(' / ')}` : ''}</p></div>
        <div className="flex gap-2">
          <select id="acct-branch" value={branch?.id || ''} disabled={allowed.length < 2} onChange={(e) => setBranchId(e.target.value)} className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1.5 text-xs">{allowed.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <button onClick={load} className="bg-white/5 px-3 rounded-xl text-xs"><i className="fa-solid fa-rotate"></i></button>
        </div>
      </div>
      <div id="acct-nav" className="flex flex-wrap gap-1.5">{VIEWS.map(([k, l, ic]) => <button key={k} data-view={k} onClick={() => setView(k)} className={`acct-tab-btn px-3 py-1.5 rounded-xl text-[11px] font-bold border ${view === k ? 'active bg-gold-500 text-black border-gold-500' : 'bg-dark-900 border-white/10 text-slate-300'}`}><i className={`fa-solid ${ic} mr-1`}></i>{l}</button>)}</div>
      <p id="acct-status" className="text-[10px] px-1" style={{ color: status.bad ? '#fb7185' : undefined }}>{status.msg}</p>
      <div className="bg-dark-900 rounded-3xl border border-white/5 p-4">
        {view === 'overview' && (
          <div id="acct-view-overview" className="space-y-4">
            <div id="acct-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[['Accounts', s.accounts.length, 'fa-list-check', 'accounts', 'Selected branch overview'], ['Journal Entries', s.journals.length, 'fa-book-open', 'journals', 'Selected branch overview'], ['Total Debits', fmt(debit, c), 'fa-arrow-trend-up', 'debits', 'Branch debit total'], ['Net Profit / (Loss)', fmt(net, c), 'fa-chart-line', 'profit', net >= 0 ? 'Current net position' : 'Current net loss']].map(([l, v, ic, k, foot]) => (
                <div key={k} className={`acct-kpi acct-kpi-${k}`}><div className="acct-kpi-top"><span>{l}</span><i className={`fa-solid ${ic}`}></i></div><div className="v">{v}</div><div className="acct-kpi-foot">{foot}</div></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div id="acct-setup-summary" className="text-xs">
                <div className="flex justify-between py-2 border-b border-white/10"><span>Branch</span><b>{branch?.name}</b></div>
                <div className="flex justify-between py-2 border-b border-white/10"><span>Base currency</span><b>{c}</b></div>
                <div className="flex justify-between py-2 border-b border-white/10"><span>Active accounts</span><b>{s.accounts.filter((a) => a.is_active).length}</b></div>
                <div className="flex justify-between py-2"><span>Trial balance difference</span><b className={Math.abs(debit - credit) < 0.01 ? 'text-emerald-400' : 'text-rose-400'}>{fmt(debit - credit, c)}</b></div>
              </div>
              <div id="acct-recent-journals" className="lg:col-span-2"><Table rows={s.journals.slice(0, 6)} cols={journalCols} empty="No journal entries yet." /></div>
            </div>
          </div>
        )}
        {view === 'coa' && <div id="acct-coa-table"><Table rows={[...s.accounts].sort((a, b) => String(a.account_code).localeCompare(String(b.account_code)))} cols={[{ label: 'Code', key: 'account_code' }, { label: 'Account Name', key: 'account_name' }, { label: 'Type', key: 'account_type' }, { label: 'Normal Balance', key: 'normal_balance' }, { label: 'System', render: (r) => (r.is_system ? 'Yes' : 'No') }, { label: 'Status', render: (r) => (r.is_active ? 'Active' : 'Inactive') }]} /></div>}
        {view === 'journals' && <div id="acct-journals-table"><Table rows={s.journals} cols={journalCols} empty="No journal entries have been recorded for this branch." /></div>}
        {view === 'ledger' && <div id="acct-ledger-table"><Table rows={s.ledger} cols={[{ label: 'Date', key: 'entry_date' }, { label: 'Entry #', key: 'entry_number' }, { label: 'Account', render: acct }, { label: 'Description', render: (r) => r.line_description || r.journal_description }, { label: 'Currency', key: 'currency' }, { label: 'Debit', render: (r) => fmt(r.debit_base, c) }, { label: 'Credit', render: (r) => fmt(r.credit_base, c) }, { label: 'Status', key: 'status' }]} /></div>}
        {view === 'trial' && <div id="acct-trial-table"><Table rows={s.trial} cols={[{ label: 'Code', key: 'account_code' }, { label: 'Account', key: 'account_name' }, { label: 'Type', key: 'account_type' }, { label: 'Debit', render: (r) => fmt(r.debit_base, c) }, { label: 'Credit', render: (r) => fmt(r.credit_base, c) }, { label: 'Net Balance', render: (r) => fmt(r.net_balance_base, c) }]} /></div>}
        {view === 'pl' && <div id="acct-pl-table"><Table rows={s.pl} cols={[{ label: 'Code', key: 'account_code' }, { label: 'Account', key: 'account_name' }, { label: 'Type', key: 'account_type' }, { label: 'Revenue', render: (r) => fmt(r.revenue_base, c) }, { label: 'Expense', render: (r) => fmt(r.expense_base, c) }, { label: 'Net', render: (r) => fmt(r.net_balance_base, c) }]} /></div>}
        {view === 'bs' && <div id="acct-bs-table"><Table rows={s.bs} cols={[{ label: 'Code', key: 'account_code' }, { label: 'Account', key: 'account_name' }, { label: 'Type', key: 'account_type' }, { label: 'Debit', render: (r) => fmt(r.debit_base, c) }, { label: 'Credit', render: (r) => fmt(r.credit_base, c) }, { label: 'Balance', render: (r) => fmt(r.net_balance_base, c) }]} /></div>}
        {view === 'cash' && <div id="acct-cash-table"><Table rows={s.cash} cols={[{ label: 'Date', key: 'entry_date' }, { label: 'Entry #', key: 'entry_number' }, { label: 'Account', render: acct }, { label: 'Description', key: 'journal_description' }, { label: 'Currency', key: 'currency' }, { label: 'Inflow', render: (r) => fmt(r.credit_base, c) }, { label: 'Outflow', render: (r) => fmt(r.debit_base, c) }, { label: 'Group', key: 'cash_account_group' }]} /></div>}
      </div>
    </section>
  );
}
