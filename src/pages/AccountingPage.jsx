// AccountingPage — converted from <section id="tab-accounting"> (original line 1890).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function AccountingPage() {
  return (
    <section id="tab-accounting" className="tab-content hidden space-y-5 animate-fade">
      <div className="acct-hero rounded-3xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="acct-hero-icon">
              <i className="fa-solid fa-chart-pie"></i>
            </div>
            <div>
              <div className="acct-eyebrow">
                SHIDA FINANCE CENTER
              </div>
              <h2 className="text-2xl sm:text-3xl font-black acct-heading">
                {"Accounting & Finance"}
              </h2>
              <p className="text-xs sm:text-sm acct-subtitle mt-1">
                Manage accounts, track transactions and understand business performance.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center acct-toolbar">
            <label className="acct-select-wrap">
              <i className="fa-solid fa-code-branch"></i>
              <select id="acct-branch" data-legacy-onchange="loadAccountingWorkspace()"></select>
            </label>
            {" "}
            <button className="acct-refresh" data-legacy-onclick="loadAccountingWorkspace()">
              <i className="fa-solid fa-rotate mr-2"></i>
              Refresh data
            </button>
          </div>
        </div>
        <div className="acct-meta-line">
          <span className="acct-live-dot"></span>
          <span id="acct-branch-meta">
            Loading branch details…
          </span>
        </div>
        <div className="acct-nav-wrap">
          <div className="acct-nav-label">
            FINANCE WORKSPACE
          </div>
          <div className="flex gap-2" id="acct-nav">
            <button className="acct-tab-btn active" data-view="overview" data-legacy-onclick="showAccountingView('overview')">
              <i className="fa-solid fa-grid-2"></i>
              Overview
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="coa" data-legacy-onclick="showAccountingView('coa')">
              <i className="fa-solid fa-list-check"></i>
              Chart of Accounts
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="journals" data-legacy-onclick="showAccountingView('journals')">
              <i className="fa-solid fa-book"></i>
              Journal Entries
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="ledger" data-legacy-onclick="showAccountingView('ledger')">
              <i className="fa-solid fa-book-open"></i>
              General Ledger
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="trial" data-legacy-onclick="showAccountingView('trial')">
              <i className="fa-solid fa-scale-balanced"></i>
              Trial Balance
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="pl" data-legacy-onclick="showAccountingView('pl')">
              <i className="fa-solid fa-chart-line"></i>
              {"Profit & Loss"}
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="bs" data-legacy-onclick="showAccountingView('bs')">
              <i className="fa-solid fa-building-columns"></i>
              Balance Sheet
            </button>
            {" "}
            <button className="acct-tab-btn" data-view="cash" data-legacy-onclick="showAccountingView('cash')">
              <i className="fa-solid fa-money-bill-transfer"></i>
              Cash Movements
            </button>
          </div>
        </div>
      </div>
      <div id="acct-status" className="text-xs text-slate-400 px-1" aria-live="polite"></div>
      <div id="acct-view-overview" className="acct-view space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3" id="acct-kpis"></div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="acct-panel bg-dark-900 border border-white/10 rounded-2xl p-4 sm:p-5">
            <div className="acct-panel-title">
              <span className="acct-panel-icon">
                <i className="fa-solid fa-sliders"></i>
              </span>
              <div>
                <h3 className="font-bold text-sm">
                  Accounting setup
                </h3>
                <p className="acct-panel-hint">
                  Branch configuration and balance health
                </p>
              </div>
            </div>
            <div id="acct-setup-summary" className="text-xs text-slate-400">
              Loading…
            </div>
          </div>
          <div className="acct-panel bg-dark-900 border border-white/10 rounded-2xl p-4 sm:p-5">
            <div className="acct-panel-title">
              <span className="acct-panel-icon">
                <i className="fa-solid fa-clock-rotate-left"></i>
              </span>
              <div>
                <h3 className="font-bold text-sm">
                  Recent journal entries
                </h3>
                <p className="acct-panel-hint">
                  Latest financial activity for this branch
                </p>
              </div>
            </div>
            <div id="acct-recent-journals" className="overflow-x-auto text-xs"></div>
          </div>
        </div>
      </div>
      <div id="acct-view-coa" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          Chart of Accounts
        </h3>
        <div id="acct-coa-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-journals" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-bold">
            Journal Entries
          </h3>
          <span className="text-xs text-slate-400">
            Posted and draft entries for selected branch
          </span>
        </div>
        <div id="acct-journals-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-ledger" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          General Ledger
        </h3>
        <div id="acct-ledger-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-trial" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          Trial Balance
        </h3>
        <div id="acct-trial-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-pl" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          {"Profit & Loss"}
        </h3>
        <div id="acct-pl-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-bs" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          Balance Sheet
        </h3>
        <div id="acct-bs-table" className="overflow-x-auto"></div>
      </div>
      <div id="acct-view-cash" className="acct-view hidden bg-dark-900 border border-white/10 rounded-2xl p-4">
        <h3 className="font-bold mb-3">
          Cash Movements
        </h3>
        <div id="acct-cash-table" className="overflow-x-auto"></div>
      </div>
    </section>
  );
}
