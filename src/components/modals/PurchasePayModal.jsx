// PurchasePayModal — converted from <div id="purchase-pay-modal"> (original line 2703).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PurchasePayModal() {
  return (
    <div id="purchase-pay-modal" className="fixed inset-0 z-[83] hidden items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-dark-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              Supplier Payment
            </div>
            <h3 className="text-lg font-black text-white">
              Pay Supplier Balance
            </h3>
          </div>
          <button type="button" data-legacy-onclick="closePurchasePayModal()" className="text-slate-400 text-2xl">
            ×
          </button>
        </div>
        <div className="rounded-xl bg-dark-950 p-3">
          <div id="purchase-pay-supplier" className="text-sm font-bold text-white">
            Supplier
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {"Remaining balance: "}
            <b id="purchase-pay-remaining" className="text-rose-300">
              0.00
            </b>
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-400">
            Payment amount (
            <select id="purchase-pay-currency" className="ml-1 rounded-lg border border-white/10 bg-dark-950 px-2 py-1 text-amber-300 font-bold"></select>
            )
          </label>
          <input id="purchase-pay-amount" type="number" min="0.01" step="0.01" className="mt-1 w-full rounded-xl border border-white/10 bg-dark-950 p-3 text-sm text-white" />
        </div>
        <div>
          <label className="block text-xs text-slate-400">
            Payment method
          </label>
          <select id="purchase-pay-method" className="mt-1 w-full rounded-xl border border-white/10 bg-dark-950 p-3 text-sm text-white">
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
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" data-legacy-onclick="closePurchasePayModal()" className="rounded-xl bg-white/5 px-4 py-2 text-xs">
            Cancel
          </button>
          <button id="purchase-pay-save-btn" type="button" data-legacy-onclick="savePurchasePayment()" className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-black">
            Record Payment
          </button>
        </div>
      </div>
    </div>
  );
}
