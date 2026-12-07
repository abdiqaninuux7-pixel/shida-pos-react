// DashboardPage — converted from <section id="tab-dashboard"> (original line 1447).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function DashboardPage() {
  return (
    <section id="tab-dashboard" className="tab-content space-y-6 animate-fade">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div data-legacy-onclick="filterDashboardMetric('sales')" className="bg-dark-900 border border-white/5 p-5 rounded-3xl shadow-xl flex items-center gap-4 cursor-pointer hover:border-gold-500/50 transition">
          <div className="w-12 h-12 rounded-2xl bg-gold-500/20 text-gold-400 flex items-center justify-center text-xl">
            <i className="fa-solid fa-cash-register"></i>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              {"Today's Sales"}
            </p>
            <h3 id="dash-sales-count" className="text-2xl font-black mt-0.5">
              0
            </h3>
          </div>
        </div>
        <div data-legacy-onclick="filterDashboardMetric('revenue')" className="bg-dark-900 border border-white/5 p-5 rounded-3xl shadow-xl flex items-center gap-4 cursor-pointer hover:border-amber-500/50 transition">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-xl">
            <i className="fa-solid fa-wallet"></i>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              {"Today's Revenue"}
            </p>
            <h3 id="dash-revenue" className="text-2xl font-black text-gold-400 mt-0.5">
              $0.00
            </h3>
          </div>
        </div>
        <div data-legacy-onclick="filterDashboardMetric('products')" className="bg-dark-900 border border-white/5 p-5 rounded-3xl shadow-xl flex items-center gap-4 cursor-pointer hover:border-blue-500/50 transition">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center text-xl">
            <i className="fa-solid fa-shirt"></i>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              Total Products
            </p>
            <h3 id="dash-products-count" className="text-2xl font-black mt-0.5">
              0
            </h3>
          </div>
        </div>
        <div data-legacy-onclick="filterDashboardMetric('lowstock')" className="bg-dark-900 border border-white/5 p-5 rounded-3xl shadow-xl flex items-center gap-4 cursor-pointer hover:border-rose-500/50 transition">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-xl">
            <i className="fa-solid fa-triangle-exclamation"></i>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              Low Stock Alert
            </p>
            <h3 id="dash-low-stock" className="text-2xl font-black text-rose-400 mt-0.5">
              0
            </h3>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500/15 bg-gradient-to-r from-gold-500/10 via-dark-900 to-dark-900 px-4 py-3">
        <div className="flex items-center gap-2 text-xs">
          <i className="fa-solid fa-sparkles text-gold-400"></i>
          <span className="font-bold text-slate-200">
            SHIDA Branch Overview
          </span>
          <span className="text-slate-500">
            Live figures for the selected branch
          </span>
        </div>
        {" "}
        <button type="button" data-legacy-onclick="switchTab('closed-shifts')" className="text-[11px] font-bold text-gold-300 hover:text-gold-200">
          {"View Closed Shifts "}
          <i className="fa-solid fa-arrow-right ml-1"></i>
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-dark-900 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <i className="fa-solid fa-chart-area text-gold-400"></i>
            {" Revenue Trend (Line Chart)"}
          </h3>
          <div className="h-64 relative">
            <canvas id="revenueChart"></canvas>
          </div>
        </div>
        <div className="bg-dark-900 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <i className="fa-solid fa-chart-pie text-amber-400"></i>
            {" Sales Distribution (Doughnut Chart)"}
          </h3>
          <div className="h-64 relative flex items-center justify-center">
            <canvas id="salesPieChart"></canvas>
          </div>
        </div>
      </div>
    </section>
  );
}
