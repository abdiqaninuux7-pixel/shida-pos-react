// AppHeader — converted from <header id="header"> (original line 1401).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function AppHeader() {
  return (
    <header className="bg-dark-900 border-b border-white/10 sticky top-0 z-40 px-4 py-3 flex items-center justify-between shadow-xl w-full">
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-xl border border-gold-500/40 flex items-center justify-center bg-dark-950 text-gold-400 shadow-md shida-header-logo shida-logo-trigger" data-shida-logo-trigger="" role="button" tabIndex="0" title="Change SHIDA logo" aria-label="Change SHIDA logo">
          <img data-shida-logo="" alt="SHIDA logo" loading="eager" decoding="async" className="hidden w-full h-full rounded-xl object-cover" />
          {" "}
          <i className="fa-solid fa-crown text-sm" data-shida-logo-fallback=""></i>
        </div>
        <div>
          <h1 className="font-extrabold text-sm sm:text-base leading-tight flex items-center gap-2 brand-font">
            {"SHIDA "}
            <span className="gold-text">
              POS
            </span>
            {" "}
            <span id="user-role-badge" className="text-[9px] uppercase font-bold bg-gold-500/15 text-gold-400 border border-gold-500/30 px-2 py-0.5 rounded-full">
              User
            </span>
          </h1>
          <p className="text-[10px] text-gold-400 font-semibold tracking-wider">
            Fashion • Beauty • Lifestyle
          </p>
        </div>
      </div>
      {" "}
      <button type="button" id="mobile-nav-toggle" data-legacy-onclick="toggleSidebarMobile()" className="lg:hidden inline-flex w-9 h-9 items-center justify-center rounded-xl border border-gold-500/25 bg-white/5 text-gold-300" aria-label="Open navigation">
        <i className="fa-solid fa-bars"></i>
      </button>
      {" "}
      <div className="flex items-center space-x-2">
        <div id="shida-branch-context" className="hidden items-center gap-2 rounded-xl border border-gold-500/25 bg-dark-850 px-2 py-1.5 text-xs">
          <i className="fa-solid fa-store text-gold-400"></i>
          {" "}
          <select id="shida-branch-select" className="max-w-[115px] bg-transparent border-0 text-slate-100 text-xs font-semibold focus:outline-none" aria-label="Active branch">
            <option value="">
              Branch
            </option>
          </select>
        </div>
        <div className="language-switch" role="group" aria-label="System language">
          <button type="button" id="lang-en-btn" className="active" data-legacy-onclick="setShidaLanguage('en')">
            EN
          </button>
          <button type="button" id="lang-so-btn" data-legacy-onclick="setShidaLanguage('so')">
            SO
          </button>
        </div>
        {" "}
        <button type="button" data-legacy-onclick="openCalculatorModal()" className="bg-dark-850 hover:bg-white/10 text-gold-400 px-3 py-1.5 rounded-lg text-xs border border-gold-500/30 transition flex items-center gap-1.5 cursor-pointer" title="Open Calculator">
          <i className="fa-solid fa-calculator"></i>
          {" "}
          <span className="hidden lg:inline">
            Calc
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="manualRefreshData()" className="bg-dark-850 hover:bg-white/10 text-gold-400 px-3 py-1.5 rounded-lg text-xs border border-gold-500/30 transition flex items-center gap-1.5 cursor-pointer" title="Sync Data">
          <i className="fa-solid fa-rotate"></i>
          {" "}
          <span className="hidden lg:inline">
            Refresh
          </span>
        </button>
        {" "}
        <button data-legacy-onclick="toggleTheme()" className="bg-dark-850 hover:bg-white/10 text-gold-400 px-3 py-1.5 rounded-lg text-xs border border-white/10 transition cursor-pointer" title="Toggle Light/Dark Theme">
          <i id="theme-icon" className="fa-solid fa-sun"></i>
        </button>
        {" "}
        <div className="bg-dark-850 px-2.5 py-1.5 rounded-xl border border-white/10 flex items-center gap-2 text-xs">
          <span id="global-rate-label" className="text-slate-400 text-[10px] whitespace-nowrap">
            RATE ($1 =):
          </span>
          {" "}
          <input type="number" id="global-rate" defaultValue="11600" step="any" data-legacy-onchange="updateExchangeRate(this.value)" className="w-20 bg-dark-950 border border-white/10 rounded px-1.5 py-0.5 text-gold-400 font-bold text-right font-mono" />
          {" "}
          <span id="global-rate-suffix" className="text-slate-400 text-[10px]">
            SLSH
          </span>
        </div>
        {" "}
        <button data-legacy-onclick="openChangePasswordModal()" id="btn-change-pass" className="bg-dark-850 hover:bg-white/10 text-slate-300 px-3 py-1.5 rounded-lg text-xs border border-white/10 transition cursor-pointer" title="Change Password">
          <i className="fa-solid fa-key"></i>
        </button>
        {" "}
        <button data-legacy-onclick="logoutSystem()" className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 px-3 py-1.5 rounded-lg text-xs border border-rose-500/30 transition cursor-pointer" title="Logout">
          <i className="fa-solid fa-right-from-bracket"></i>
        </button>
        {" "}
        <button data-legacy-onclick="openAddProductModal()" id="header-add-btn" className="gold-gradient text-black font-extrabold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 hover:brightness-110 shadow-md transition cursor-pointer">
          <i className="fa-solid fa-plus"></i>
          {" "}
          <span id="header-add-text">
            Add New
          </span>
        </button>
      </div>
    </header>
  );
}
