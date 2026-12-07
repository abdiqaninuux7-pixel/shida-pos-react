// PurchaseModal — converted from <div id="purchase-modal"> (original line 2689).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PurchaseModal() {
  return (
    <div id="purchase-modal" className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm hidden items-center justify-center p-3">
      <div className="bg-dark-900 border border-white/10 rounded-3xl p-5 w-full max-w-3xl max-h-[94vh] overflow-y-auto space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-black text-gold-400">
            New Stock Purchase
          </h3>
          <button data-legacy-onclick="closePurchaseModal()" className="text-slate-400 text-xl">
            ×
          </button>
        </div>
        <div className="rounded-xl border border-gold-400/20 bg-gold-400/5 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-300">
            {"Recording purchase for "}
            <b id="purchase-modal-branch" className="text-gold-300">
              —
            </b>
          </div>
          <label className="text-xs text-slate-300">
            {"Currency "}
            <select id="purchase-currency" data-legacy-onchange="updatePurchaseTotals()" className="ml-2 bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-white"></select>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400">
              Supplier name
            </label>
            <input id="purchase-supplier" className="w-full mt-1 bg-dark-950 border border-white/10 rounded-xl p-2.5 text-sm" placeholder="Supplier / wholesaler" />
          </div>
          <div>
            <label className="text-xs text-slate-400">
              Purchase date
            </label>
            <input id="purchase-date" type="date" className="w-full mt-1 bg-dark-950 border border-white/10 rounded-xl p-2.5 text-sm" />
          </div>
        </div>
        <div className="flex justify-between items-center">
          <b className="text-sm">
            Items
          </b>
          <button data-legacy-onclick="addPurchaseLine()" className="text-xs text-gold-400 border border-gold-500/30 rounded-lg px-3 py-2">
            + Add item
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-slate-400">
              <tr>
                <th className="p-2 text-left">
                  Product / Option
                </th>
                <th className="p-2">
                  Qty
                </th>
                <th className="p-2">
                  Unit cost
                </th>
                <th className="p-2 text-right">
                  Total
                </th>
                <th></th>
              </tr>
            </thead>
            <tbody id="purchase-lines"></tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-slate-400">
              Discount (
              <span id="purchase-currency-label">
                SLSH
              </span>
              )
            </label>
            <input id="purchase-discount" type="number" min="0" step="0.01" defaultValue="0" data-legacy-oninput="updatePurchaseTotals()" className="w-full mt-1 bg-dark-950 border border-white/10 rounded-xl p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400">
              Paid now (
              <span id="purchase-paid-currency-label">
                SLSH
              </span>
              )
            </label>
            <input id="purchase-paid" type="number" min="0" step="0.01" defaultValue="0" data-legacy-oninput="updatePurchaseTotals()" className="w-full mt-1 bg-dark-950 border border-white/10 rounded-xl p-2 text-sm" />
          </div>
          <div className="bg-dark-950 rounded-xl p-3">
            <div className="flex justify-between text-xs">
              <span>
                Total
              </span>
              <b id="purchase-modal-total">
                $0.00
              </b>
            </div>
            <div className="flex justify-between text-xs mt-2">
              <span>
                Balance
              </span>
              <b id="purchase-modal-balance" className="text-rose-400">
                $0.00
              </b>
            </div>
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-400">
            Payment method / account
          </label>
          <select id="purchase-payment-method" className="w-full mt-1 bg-dark-950 border border-white/10 rounded-xl p-2.5 text-sm">
            <option>
              Cash
            </option>
            <option>
              Zaad
            </option>
            <option>
              eDahab
            </option>
            <option>
              Bank
            </option>
            <option>
              Credit / Pay Later
            </option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button data-legacy-onclick="closePurchaseModal()" className="bg-white/5 rounded-xl px-4 py-2 text-xs">
            Cancel
          </button>
          <button id="purchase-save-btn" data-legacy-onclick="savePurchase()" className="gold-gradient text-black font-black rounded-xl px-5 py-2 text-xs">
            Save Purchase
          </button>
        </div>
        <p className="text-[10px] text-slate-500">
          Saving a purchase increases product stock. The unpaid amount becomes supplier balance, not an operating expense.
        </p>
      </div>
    </div>
  );
}
