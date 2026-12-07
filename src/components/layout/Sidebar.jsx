// Sidebar — converted from <aside id="app-sidebar"> (original line 1362).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function Sidebar() {
  return (
    <aside id="app-sidebar" aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark shida-sidebar-logo shida-logo-trigger" data-shida-logo-trigger="" role="button" tabIndex="0" title="Change SHIDA logo" aria-label="Change SHIDA logo">
          <img data-shida-logo="" alt="SHIDA logo" loading="eager" decoding="async" />
          <i className="fa-solid fa-crown text-3xl" data-shida-logo-fallback="" aria-hidden="true"></i>
        </div>
        <div className="sidebar-brand-copy min-w-0 flex-1">
          <div className="brand-font font-black text-base tracking-wider">
            <span className="gold-text">
              SHIDA
            </span>
          </div>
          <div className="text-[9px] text-slate-400 font-semibold tracking-[.15em] uppercase">
            POS · Workspace
          </div>
        </div>
        {" "}
        <button type="button" className="sidebar-collapse-btn hidden lg:inline-flex" data-legacy-onclick="toggleSidebarCollapse()" title="Collapse sidebar" aria-label="Collapse sidebar">
          <i id="sidebar-collapse-icon" className="fa-solid fa-angles-left"></i>
        </button>
        {" "}
        <button type="button" className="sidebar-collapse-btn lg:hidden" data-legacy-onclick="closeSidebarMobile()" title="Close menu" aria-label="Close menu">
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div className="sidebar-section-label">
        Workspace
      </div>
      <nav className="sidebar-nav" aria-label="Workspace tabs">
        <button data-legacy-onclick="switchTab('dashboard')" id="tab-btn-dashboard" className="tab-button sidebar-nav-btn bg-gold-500 text-black shadow-md">
          <span className="sidebar-icon">
            <i className="fa-solid fa-chart-line"></i>
          </span>
          <span className="sidebar-label">
            Dashboard
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('pos')" id="tab-btn-pos" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-cash-register"></i>
          </span>
          <span className="sidebar-label">
            POS / Sales
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('inventory')" id="tab-btn-inventory" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-boxes-stacked"></i>
          </span>
          <span className="sidebar-label">
            Inventory
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('transfers')" id="tab-btn-transfers" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-right-left"></i>
          </span>
          <span className="sidebar-label">
            Stock Transfers
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('purchases')" id="tab-btn-purchases" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-truck-ramp-box"></i>
          </span>
          <span className="sidebar-label">
            Purchases
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('sales')" id="tab-btn-sales" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-receipt"></i>
          </span>
          <span className="sidebar-label">
            Sales History
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('closed-shifts')" id="tab-btn-closed-shifts" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-clock-rotate-left"></i>
          </span>
          <span className="sidebar-label">
            Closed Shifts
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('customers')" id="tab-btn-customers" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-users"></i>
          </span>
          <span className="sidebar-label">
            Customers
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('debts')" id="tab-btn-debts" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-hand-holding-dollar"></i>
          </span>
          <span className="sidebar-label">
            Debts
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('expenses')" id="tab-btn-expenses" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-wallet"></i>
          </span>
          <span className="sidebar-label">
            Expenses
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('reports')" id="tab-btn-reports" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-chart-pie"></i>
          </span>
          <span className="sidebar-label">
            Reports
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('accounting')" id="tab-btn-accounting" className="tab-button sidebar-nav-btn">
          <span className="sidebar-icon">
            <i className="fa-solid fa-calculator"></i>
          </span>
          <span className="sidebar-label">
            Accounting
          </span>
        </button>
      </nav>
      <div className="sidebar-section-label mt-4">
        Administration
      </div>
      <nav className="sidebar-nav" aria-label="Administration">
        <button data-legacy-onclick="switchTab('superadmin')" id="tab-btn-superadmin" className="tab-button sidebar-nav-btn hidden">
          <span className="sidebar-icon">
            <i className="fa-solid fa-shield-halved"></i>
          </span>
          <span className="sidebar-label">
            Super Admin
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="switchTab('whatsapp-settings')" id="tab-btn-whatsapp-settings" className="tab-button sidebar-nav-btn hidden">
          <span className="sidebar-icon">
            <i className="fa-brands fa-whatsapp"></i>
          </span>
          <span className="sidebar-label">
            WhatsApp Settings
          </span>
        </button>
      </nav>
      <div className="sidebar-footer">
        <div className="flex items-center gap-2.5 rounded-xl p-2 bg-white/[.035] border border-white/[.06]">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-gold-300 bg-gold-500/10 border border-gold-500/20">
            <i className="fa-solid fa-user-shield text-xs"></i>
          </div>
          <div className="sidebar-footer-copy min-w-0 flex-1">
            <div id="sidebar-user-name" className="text-[10px] font-bold text-slate-200 truncate">
              Signed-in User
            </div>
            <div id="sidebar-user-role" className="text-[9px] text-gold-400">
              Secure workspace
            </div>
          </div>
          {" "}
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.7)]"></span>
        </div>
      </div>
    </aside>
  );
}
