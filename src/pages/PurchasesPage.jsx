// PurchasesPage — converted from <section id="tab-purchases"> (original line 1614).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PurchasesPage() {
  return (
    <section id="tab-purchases" className="tab-content hidden space-y-4 animate-fade">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-dark-900 border border-white/5 rounded-3xl p-4">
        <div>
          <h2 className="font-black text-base text-gold-400">
            <i className="fa-solid fa-truck-ramp-box mr-2"></i>
            Purchases
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Stock purchases, suppliers and outstanding balances
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-gold-400/20 bg-dark-950 px-3 py-2 text-xs">
            <span className="text-slate-400">
              Purchase Branch
            </span>
            <select id="purchase-branch-select" data-legacy-onchange="changePurchaseBranch(this.value)" className="max-w-[145px] bg-transparent text-white font-bold outline-none">
              <option value="">
                Loading...
              </option>
            </select>
          </label>
          {" "}
          <span id="purchase-branch-currency-hint" className="text-[10px] text-slate-400"></span>
          {" "}
          <button data-legacy-onclick="loadPurchasesModule()" className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs">
            <i className="fa-solid fa-rotate mr-1"></i>
            Refresh
          </button>
          {" "}
          <button data-legacy-onclick="snapshotExistingStock()" className="bg-white/5 border border-amber-400/30 text-amber-300 rounded-xl px-3 py-2 text-xs">
            Record Opening Stock
          </button>
          {" "}
          <button data-legacy-onclick="openPurchaseModal()" className="gold-gradient text-black font-bold rounded-xl px-4 py-2 text-xs">
            <i className="fa-solid fa-plus mr-1"></i>
            New Purchase
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4">
          <p className="text-xs text-slate-400">
            Purchase Total
          </p>
          <h3 id="purchase-total-card" className="text-2xl font-black text-gold-400">
            $0.00
          </h3>
        </div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4">
          <p className="text-xs text-slate-400">
            Paid to Suppliers
          </p>
          <h3 id="purchase-paid-card" className="text-2xl font-black text-emerald-400">
            $0.00
          </h3>
        </div>
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-4">
          <p className="text-xs text-slate-400">
            Supplier Balance
          </p>
          <h3 id="purchase-balance-card" className="text-2xl font-black text-rose-400">
            $0.00
          </h3>
        </div>
      </div>
      <div className="bg-dark-900 border border-white/5 rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm">
            Purchase History
          </h3>
          <input id="purchase-search" data-legacy-oninput="renderPurchasesTable()" placeholder="Search supplier / receipt..." className="bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 border-b border-white/10">
              <tr>
                <th className="p-3">
                  Date
                </th>
                <th className="p-3">
                  Purchase #
                </th>
                <th className="p-3">
                  Supplier
                </th>
                <th className="p-3 text-right">
                  Total
                </th>
                <th className="p-3 text-right">
                  Paid
                </th>
                <th className="p-3 text-right">
                  Balance
                </th>
                <th className="p-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody id="purchases-tbody">
              <tr>
                <td colSpan="7" className="p-4 text-center text-slate-500">
                  Load purchases to begin
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-dark-900 border border-white/5 rounded-3xl p-4 space-y-3">
        <h3 className="font-bold text-sm">
          Supplier Balances
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 border-b border-white/10">
              <tr>
                <th className="p-3">
                  Supplier
                </th>
                <th className="p-3 text-right">
                  Purchased
                </th>
                <th className="p-3 text-right">
                  Paid
                </th>
                <th className="p-3 text-right">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody id="purchase-suppliers-tbody"></tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
