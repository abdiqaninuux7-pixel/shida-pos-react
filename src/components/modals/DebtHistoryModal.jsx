// DebtHistoryModal — converted from <div id="debt-history-modal"> (original line 2588).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function DebtHistoryModal() {
  return (
    <div id="debt-history-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-lg w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="font-bold text-sm text-gold-400">
            <i className="fa-solid fa-clock-rotate-left mr-1.5"></i>
            {" Payment History"}
          </h3>
          {" "}
          <button data-legacy-onclick="closeDebtHistoryModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">
              Customer:
            </span>
            <span id="hist-cust-name" className="font-bold text-white"></span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">
              Receipt / Debt ID:
            </span>
            <span id="hist-debt-receipt" className="font-mono font-bold text-gold-400"></span>
          </div>
          <div className="flex justify-between border-t border-white/5 pt-1.5 mt-1">
            <span className="text-slate-400">
              Original Debt:
            </span>
            <span id="hist-orig-debt" className="font-mono font-bold text-white"></span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">
              Total Paid:
            </span>
            <span id="hist-total-paid" className="font-mono font-bold text-gold-400"></span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">
              Remaining Balance:
            </span>
            <span id="hist-remaining" className="font-mono font-bold text-rose-400"></span>
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold text-slate-300 mb-2">
            Payment Transactions
          </h4>
          <div className="bg-dark-950 rounded-2xl p-3 border border-white/5 max-h-48 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 uppercase border-b border-white/5">
                <tr>
                  <th className="p-2">
                    Date
                  </th>
                  <th className="p-2 text-right">
                    Amount
                  </th>
                  <th className="p-2">
                    Method
                  </th>
                  <th className="p-2">
                    Note
                  </th>
                </tr>
              </thead>
              <tbody id="debt-history-tbody" className="divide-y divide-white/5 text-slate-300">
                <tr>
                  <td colSpan="4" className="p-3 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="text-center pt-2">
          <button data-legacy-onclick="closeDebtHistoryModal()" className="px-6 py-2 bg-dark-800 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
