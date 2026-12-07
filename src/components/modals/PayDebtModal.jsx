// PayDebtModal — converted from <div id="pay-debt-modal"> (original line 2561).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PayDebtModal() {
  return (
    <div id="pay-debt-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="font-bold text-sm text-gold-400">
            Pay Debt Payment
          </h3>
          {" "}
          <button data-legacy-onclick="closePayDebtModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <form data-legacy-onsubmit="executeDebtPayment(event)" className="space-y-3 text-xs">
          <input type="hidden" id="pay-debt-id" />
          {" "}
          <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">
                Customer Name:
              </span>
              <span id="pay-cust-name" className="font-bold text-white"></span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                Debt / Receipt ID:
              </span>
              <span id="pay-debt-receipt" className="font-mono font-bold text-gold-400"></span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                Current Balance:
              </span>
              <span id="pay-current-balance" className="font-mono font-bold text-rose-400"></span>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label id="pay-amount-label" className="block text-slate-400 mb-1">
                  Payment Amount (USD)
                </label>
                <input type="number" step="any" min="0.01" id="pay-amount-input" required className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-white font-mono font-bold text-sm focus:outline-none focus:border-gold-500" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  Pay in
                </label>
                <select id="pay-debt-currency" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-gold-400 font-bold"></select>
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">
                Payment Method
              </label>
              <select id="pay-debt-method" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white">
                <option value="cash">
                  Cash
                </option>
                <option value="zaad">
                  ZAAD
                </option>
                <option value="edahab">
                  EDAHAB
                </option>
                <option value="card">
                  Card
                </option>
                <option value="bank">
                  Bank Transfer
                </option>
                <option value="other">
                  Other
                </option>
              </select>
            </div>
          </div>
          <div id="pay-debt-error" className="hidden bg-rose-500/20 border border-rose-500/40 text-rose-300 p-2 rounded-xl text-xs font-bold text-center"></div>
          <div className="pt-2 flex gap-2">
            <button type="submit" className="flex-1 gold-gradient text-black font-extrabold py-2.5 rounded-xl text-xs shadow cursor-pointer">
              Confirm Payment
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closePayDebtModal()" className="px-4 py-2.5 bg-dark-800 text-slate-300 rounded-xl text-xs cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
