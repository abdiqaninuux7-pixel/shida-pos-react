// RegisterModal — converted from <div id="register-modal"> (original line 2244).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function RegisterModal() {
  return (
    <div id="register-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-3xl w-full rounded-3xl p-6 shadow-2xl relative space-y-5 animate-fade max-h-[90vh] overflow-y-auto" id="register-modal-content">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="font-extrabold text-base text-gold-400" id="reg-modal-title">
              Daily Register - Products Sold Today
            </h3>
            <p className="text-[10px] text-slate-400" id="reg-modal-date">
              {"SHIDA FASHION & LIFESTYLE"}
            </p>
          </div>
          {" "}
          <button data-legacy-onclick="closeRegisterModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-dark-950 p-3 rounded-2xl border border-gold-500/30">
            <span className="text-[10px] text-slate-400">
              Zaad (USD / Cash)
            </span>
            {" "}
            <div id="reg-zaad-usd" className="text-sm font-bold text-gold-400 mt-1">
              $0.00
            </div>
          </div>
          <div className="bg-dark-950 p-3 rounded-2xl border border-gold-500/30">
            <span className="text-[10px] text-slate-400">
              Zaad (SLSH)
            </span>
            {" "}
            <div id="reg-zaad-slsh" className="text-sm font-bold text-gold-400 mt-1">
              0 SLSH
            </div>
          </div>
          <div className="bg-dark-950 p-3 rounded-2xl border border-blue-500/30">
            <span className="text-[10px] text-slate-400">
              Edahab (USD / Cash)
            </span>
            {" "}
            <div id="reg-edahab-usd" className="text-sm font-bold text-blue-400 mt-1">
              $0.00
            </div>
          </div>
          <div className="bg-dark-950 p-3 rounded-2xl border border-blue-500/30">
            <span className="text-[10px] text-slate-400">
              Edahab (SLSH)
            </span>
            {" "}
            <div id="reg-edahab-slsh" className="text-sm font-bold text-blue-400 mt-1">
              0 SLSH
            </div>
          </div>
        </div>
        <div className="bg-dark-950 p-4 rounded-2xl border border-white/5 space-y-3">
          <h4 className="font-bold text-xs text-gold-400">
            POS Daily Report - Net Products After Returns
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
                <tr>
                  <th className="p-2.5">
                    No
                  </th>
                  <th className="p-2.5">
                    Item Name
                  </th>
                  <th className="p-2.5 text-center">
                    Qty
                  </th>
                  <th className="p-2.5 text-right">
                    Average Price
                  </th>
                  <th className="p-2.5 text-right">
                    Total ($)
                  </th>
                  <th className="p-2.5 text-center">
                    Payment Type
                  </th>
                </tr>
              </thead>
              <tbody id="reg-products-tbody" className="divide-y divide-white/5 text-slate-300">
                <tr>
                  <td colSpan="6" className="p-4 text-center text-slate-500">
                    No items sold in this shift yet.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="bg-[#10151e] border border-white/10 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">
                Net Sales
              </span>
              <span id="reg-grand-total-display" className="font-mono font-bold text-sm text-amber-300">
                $0.00
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">
                Collected · Net
              </span>
              <span id="reg-total-paid-display" className="font-mono font-bold text-sm text-emerald-300">
                $0.00
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">
                Returns
              </span>
              <span id="reg-total-returns-display" className="font-mono font-bold text-sm text-orange-300">
                $0.00
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">
                Debt · Net
              </span>
              <span id="reg-total-debt-display" className="font-mono font-bold text-sm text-rose-300">
                $0.00
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-2 no-print">
          <button data-legacy-onclick="window.printShidaSection('inventory-table-card')" className="gold-gradient text-black font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer">
            <i className="fa-solid fa-print mr-1"></i>
            {" Print Report"}
          </button>
          {" "}
          <button data-legacy-onclick="openConfirmShiftModal()" className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer">
            <i className="fa-solid fa-lock mr-1"></i>
            {" Close Register"}
          </button>
          {" "}
          <button data-legacy-onclick="closeRegisterModal()" className="px-5 py-2.5 bg-dark-800 text-slate-300 font-bold rounded-xl text-xs cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
