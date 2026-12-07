// OpeningStockModal — converted from <div id="opening-stock-modal"> (original line 2713).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function OpeningStockModal() {
  return (
    <div id="opening-stock-modal" className="fixed inset-0 z-[84] hidden items-center justify-center bg-black/85 backdrop-blur-sm p-3">
      <div className="w-full max-w-5xl max-h-[94vh] overflow-hidden rounded-3xl border border-amber-400/20 bg-dark-900 text-white flex flex-col">
        <div className="flex items-center justify-between gap-3 p-5 border-b border-white/10">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              Initial Inventory Setup
            </div>
            <h3 className="text-xl font-black">
              Opening Stock Entry
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Geli stock-gii meheraddu hore u haysatay. Supplier looma baahna.
            </p>
          </div>
          <button type="button" data-legacy-onclick="closeOpeningStockModal()" className="text-slate-400 text-2xl">
            ×
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-4">
          <div className="rounded-xl bg-dark-950 p-3">
            <div className="text-[10px] text-slate-400">
              Products
            </div>
            <b id="opening-stock-products" className="text-xl">
              0
            </b>
          </div>
          <div className="rounded-xl bg-dark-950 p-3">
            <div className="text-[10px] text-slate-400">
              Units
            </div>
            <b id="opening-stock-units" className="text-xl">
              0
            </b>
          </div>
          <div className="rounded-xl bg-dark-950 p-3">
            <div className="text-[10px] text-slate-400">
              Known value
            </div>
            <b id="opening-stock-value" className="text-xl text-amber-300">
              0.00
            </b>
          </div>
          <div className="rounded-xl bg-dark-950 p-3">
            <div className="text-[10px] text-slate-400">
              Unknown cost lines
            </div>
            <b id="opening-stock-unknown" className="text-xl text-orange-300">
              0
            </b>
          </div>
        </div>
        <div className="px-4 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300">
            {"Branch: "}
            <b id="opening-stock-branch" className="text-amber-300">
              —
            </b>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <label className="text-xs text-slate-300">
              {"Opening date "}
              <input id="opening-stock-date" type="date" className="ml-1 bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-white" />
            </label>
            <label className="text-xs text-slate-300">
              {"Currency "}
              <select id="opening-stock-currency" className="ml-1 bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-white"></select>
            </label>
          </div>
        </div>
        <div className="mx-4 mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-[11px] text-slate-300">
          Alaab kasta geli tiradeeda. Cost-ka geli haddii aad taqaan; haddii aadan aqoon, ku dhaaf 0. Qiimaha iibka (selling price) looma adeegsanayo cost. Marka la xaqiijiyo, stock-ga branch-kan ayaa la dejinayaa, waxaana la diiwaangelinayaa Opening Stock — ma aha Purchase supplier.
        </div>
        <div className="overflow-auto mx-4 mb-4 border border-white/10 rounded-xl flex-1 min-h-[180px]">
          <table className="w-full text-xs min-w-[680px]">
            <thead className="sticky top-0 bg-dark-950">
              <tr className="text-slate-400">
                <th className="p-3 text-left">
                  Product
                </th>
                <th className="p-3 text-left">
                  Variant / Size / Color
                </th>
                <th className="p-3 text-right">
                  Quantity
                </th>
                <th className="p-3 text-right">
                  Cost / Unit
                </th>
                <th className="p-3 text-right">
                  Line Value
                </th>
              </tr>
            </thead>
            <tbody id="opening-stock-lines">
              <tr>
                <td colSpan="5" className="p-5 text-center text-slate-500">
                  Loading branch products…
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-white/10">
          <button type="button" data-legacy-onclick="closeOpeningStockModal()" className="rounded-xl bg-white/5 px-4 py-2 text-xs">
            Cancel
          </button>
          <button id="opening-stock-confirm-btn" type="button" data-legacy-onclick="confirmOpeningStockSnapshot()" className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-black">
            {"Confirm Opening Stock & Add Inventory"}
          </button>
        </div>
      </div>
    </div>
  );
}
