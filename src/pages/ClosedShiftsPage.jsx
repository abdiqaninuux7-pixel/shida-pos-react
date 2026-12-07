// ClosedShiftsPage — converted from <section id="tab-closed-shifts"> (original line 1488).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ClosedShiftsPage() {
  return (
    <section id="tab-closed-shifts" className="tab-content hidden space-y-5 animate-fade">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-gold-400">
            <i className="fa-solid fa-clock-rotate-left mr-2"></i>
            Closed Shifts History
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Browse, search and print completed register reports for this branch.
          </p>
        </div>
        {" "}
        <span className="rounded-full border border-gold-500/25 bg-gold-500/10 px-3 py-1 text-[10px] font-bold text-gold-300">
          Database Synced
        </span>
      </div>
      <div className="bg-dark-900 border border-white/5 p-6 rounded-3xl shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <i className="fa-solid fa-clock-rotate-left text-gold-400"></i>
            {" Closed Shifts History (Database Synced)"}
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">
              From:
            </span>
            {" "}
            <input type="date" id="dash-shift-from" className="bg-dark-950 border border-white/10 rounded-xl px-2.5 py-1 text-white" />
            {" "}
            <span className="text-slate-400">
              To:
            </span>
            {" "}
            <input type="date" id="dash-shift-to" className="bg-dark-950 border border-white/10 rounded-xl px-2.5 py-1 text-white" />
            {" "}
            <button data-legacy-onclick="searchClosedShiftsByDateRange()" className="gold-gradient text-black font-bold px-3 py-1 rounded-xl cursor-pointer">
              Search Dates
            </button>
            {" "}
            <button data-legacy-onclick="resetDashShiftFilter()" className="bg-dark-800 text-slate-300 font-bold px-3 py-1 rounded-xl cursor-pointer">
              Latest 30
            </button>
            {" "}
            <p id="closed-shift-cache-note" className="w-full text-[10px] text-slate-500 mt-1">
              Latest 30 shifts are kept on this device. Search dates for older reports.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
              <tr>
                <th className="p-3">
                  Closing Date
                </th>
                <th className="p-3">
                  Shift Type
                </th>
                <th className="p-3">
                  Employee
                </th>
                <th className="p-3 text-center">
                  Total Sales
                </th>
                <th className="p-3 text-right">
                  Revenue ($)
                </th>
                <th className="p-3 text-center">
                  Action
                </th>
              </tr>
            </thead>
            <tbody id="dashboard-closed-shifts-tbody" className="divide-y divide-white/5 text-slate-300">
              <tr>
                <td colSpan="6" className="p-4 text-center text-slate-500">
                  Loading closed shifts...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div id="closed-shifts-older-results-controls" className="hidden pt-3 text-center">
          <button data-legacy-onclick="loadMoreClosedShiftResults()" className="bg-dark-800 border border-gold-500/30 text-gold-300 rounded-xl px-4 py-2 text-xs font-bold">
            Load 30 More Closed Shifts
          </button>
        </div>
      </div>
    </section>
  );
}
