// ShidaLowStockModal — converted from <div id="shida-low-stock-modal"> (original line 10967).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ShidaLowStockModal() {
  return (
    <div id="shida-low-stock-modal" className="hidden fixed inset-0 z-[10000] bg-black/75 backdrop-blur-sm p-3 sm:p-6 items-center justify-center">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-hidden rounded-3xl border border-rose-500/30 bg-dark-900 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between gap-3 p-5 border-b border-white/10">
          <div>
            <h3 className="font-black text-rose-300">
              <i className="fa-solid fa-triangle-exclamation mr-2"></i>
              Low Stock Alert
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              Products with stock of 3 or fewer units in the selected branch.
            </p>
          </div>
          {" "}
          <button type="button" data-legacy-onclick="window.closeShidaLowStockModal()" className="w-9 h-9 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div id="shida-low-stock-list" className="p-4 overflow-auto">
          <div className="text-center text-slate-400 text-sm py-8">
            Loading low-stock products…
          </div>
        </div>
        <div className="p-4 border-t border-white/10 flex justify-between items-center">
          <span id="shida-low-stock-count" className="text-xs text-slate-400">
            0 products
          </span>
          {" "}
          <button type="button" data-legacy-onclick="window.closeShidaLowStockModal()" className="gold-gradient text-black font-bold rounded-xl px-4 py-2 text-xs">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
