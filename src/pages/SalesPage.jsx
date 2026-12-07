// SalesPage — converted from <section id="tab-sales"> (original line 1756).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function SalesPage() {
  return (
    <section id="tab-sales" className="tab-content hidden space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-sm font-bold">
          {"Sales History & Returns"}
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-xs w-full">
          <div className="flex items-center gap-2 flex-1 min-w-[260px]">
            <input id="sales-receipt-search" type="search" placeholder="Search Receipt ID (e.g. SH-HG-000001)" className="bg-dark-950 border border-amber-500/30 rounded-xl px-3 py-2 text-white flex-1 min-w-0" data-legacy-onkeydown={"if(event.key==='Enter'){event.preventDefault();searchSaleByReceiptId();}"} />
            {" "}
            <button type="button" data-legacy-onclick="searchSaleByReceiptId()" className="gold-gradient text-black font-bold px-3 py-2 rounded-xl">
              Search Receipt ID
            </button>
          </div>
          {" "}
          <span className="text-slate-400">
            From:
          </span>
          {" "}
          <input type="date" id="sales-filter-from" className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1 text-white" />
          {" "}
          <span className="text-slate-400">
            To:
          </span>
          {" "}
          <input type="date" id="sales-filter-to" className="bg-dark-950 border border-white/10 rounded-xl px-2 py-1 text-white" />
          {" "}
          <button data-legacy-onclick="searchSalesByDateRange()" className="gold-gradient text-black font-bold px-3 py-1 rounded-xl cursor-pointer">
            Search Dates
          </button>
          {" "}
          <button data-legacy-onclick="resetSalesFilter()" className="bg-dark-800 text-slate-300 font-bold px-3 py-1 rounded-xl cursor-pointer">
            Reset
          </button>
          {" "}
          <button data-legacy-onclick="printFilteredSales()" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded-xl cursor-pointer ml-2">
            <i className="fa-solid fa-print mr-1"></i>
            {" Print Filtered"}
          </button>
        </div>
        <p id="sales-cache-note" className="w-full text-[10px] text-slate-500 mt-1">
          Showing the latest 100 sales saved on this device. Use dates to search older sales in the database.
        </p>
      </div>
      <div id="shida-sales-overview" className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-white/10 bg-dark-900 px-4 py-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Loaded Receipts
          </p>
          <strong id="shida-sales-count" className="block text-xl font-black text-slate-100 mt-1">
            0
          </strong>
        </div>
        <div className="rounded-2xl border border-white/10 bg-dark-900 px-4 py-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Items Sold
          </p>
          <strong id="shida-sales-items" className="block text-xl font-black text-slate-100 mt-1">
            0
          </strong>
        </div>
        <div className="rounded-2xl border border-white/10 bg-dark-900 px-4 py-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Returns
          </p>
          <strong id="shida-sales-returns" className="block text-xl font-black text-rose-300 mt-1">
            0
          </strong>
        </div>
        <div className="rounded-2xl border border-gold-500/20 bg-gold-500/5 px-4 py-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Net Revenue
          </p>
          <strong id="shida-sales-net" className="block text-xl font-black text-gold-300 mt-1">
            —
          </strong>
        </div>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl" id="sales-table-card-container">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
              <tr>
                <th className="p-3">
                  Receipt #
                </th>
                <th className="p-3">
                  Date
                </th>
                <th className="p-3">
                  Customer
                </th>
                <th className="p-3">
                  Items Sold
                </th>
                <th className="p-3">
                  Method
                </th>
                <th className="p-3 text-right">
                  Total ($)
                </th>
                <th className="p-3 text-center">
                  Return Status
                </th>
                <th className="p-3 text-center">
                  Action
                </th>
              </tr>
            </thead>
            <tbody id="sales-table-body" className="divide-y divide-white/5 text-slate-300"></tbody>
          </table>
        </div>
        {/* SALES HISTORY TOTAL FOOTER */}
        <div className="bg-dark-950 p-4 rounded-b-3xl border-t border-white/5 flex justify-between items-center text-xs font-bold">
          <span className="text-slate-400 uppercase tracking-wider">
            Total Sales Revenue (Loaded Results):
          </span>
          {" "}
          <span id="sales-table-total-rev" className="font-mono text-gold-400 text-sm">
            $0.00
          </span>
          {" "}
          <small className="block text-[9px] font-normal text-slate-500 mt-1 text-right">
            First amount = branch currency · USD eq. = converted US Dollar value
          </small>
        </div>
        <div id="sales-older-results-controls" className="hidden p-3 text-center border-t border-white/5">
          <button data-legacy-onclick="loadMoreSalesDateResults()" className="bg-dark-800 border border-gold-500/30 text-gold-300 rounded-xl px-4 py-2 text-xs font-bold">
            Load 100 More Sales
          </button>
        </div>
      </div>
    </section>
  );
}
