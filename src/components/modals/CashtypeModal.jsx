// CashtypeModal — converted from <div id="cashtype-modal"> (original line 2217).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function CashtypeModal() {
  return (
    <div id="cashtype-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-lg w-full rounded-3xl p-6 shadow-2xl relative space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="font-extrabold text-base text-gold-400" id="cashtype-title">
              Receipt Payment
            </h3>
            <p className="text-[10px] text-slate-400" id="cashtype-subtitle">
              Total: $0.00
            </p>
          </div>
          {" "}
          <button data-legacy-onclick="closeCashTypeModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div id="branch-payment-fields" className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-2">
            <div className="font-bold text-gold-400 flex items-center justify-between">
              <span>
                ZAAD SERVICE
              </span>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">
                SLSH (Enter either SLSH or USD)
              </label>
              <input type="number" id="zaad-slsh" data-legacy-oninput="onGatewayInput('zaad', 'slsh')" placeholder="" className="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">
                USD ($)
              </label>
              <input type="number" step="any" id="zaad-usd" data-legacy-oninput="onGatewayInput('zaad', 'usd')" placeholder="" className="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" />
            </div>
          </div>
          <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-2">
            <div className="font-bold text-blue-400 flex items-center justify-between">
              <span>
                EDAHAB SERVICE
              </span>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">
                SLSH (Enter either SLSH or USD)
              </label>
              <input type="number" id="edahab-slsh" data-legacy-oninput="onGatewayInput('edahab', 'slsh')" placeholder="" className="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">
                USD ($)
              </label>
              <input type="number" step="any" id="edahab-usd" data-legacy-oninput="onGatewayInput('edahab', 'usd')" placeholder="" className="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" />
            </div>
          </div>
        </div>
        <div id="cashtype-error-msg" className="hidden bg-rose-500/25 border border-rose-500/40 text-rose-300 p-2.5 rounded-xl text-xs font-bold text-center">
          Entered amount cannot exceed total bill!
        </div>
        <div className="bg-dark-950 p-3 rounded-xl border border-white/5 flex justify-between items-center text-xs">
          <span className="text-slate-400">
            Total Entered:
          </span>
          <span id="cashtype-entered-total" className="font-mono font-bold text-gold-400 text-sm">
            $0.00
          </span>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button data-legacy-onclick="closeCashTypeModal()" className="px-4 py-2.5 bg-dark-800 text-slate-300 rounded-xl text-xs cursor-pointer">
            Cancel
          </button>
          {" "}
          <button id="checkout-confirm-btn" data-legacy-onclick="confirmCheckoutAction()" className="gold-gradient text-black font-extrabold px-6 py-2.5 rounded-xl text-xs shadow-lg cursor-pointer flex items-center gap-1.5">
            {"Save & Print"}
          </button>
        </div>
      </div>
    </div>
  );
}
