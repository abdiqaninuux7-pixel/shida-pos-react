// ReturnModal — converted from <div id="return-modal"> (original line 2637).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ReturnModal() {
  return (
    <div id="return-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-xl w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="font-bold text-base text-rose-400">
              Return Sale Items
            </h3>
            <p className="text-[10px] text-slate-400" id="return-sale-subtitle">
              Sale ID: #
            </p>
          </div>
          {" "}
          <button data-legacy-onclick="closeReturnModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <form data-legacy-onsubmit="executeReturnSale(event)" className="space-y-4 text-xs">
          <input type="hidden" id="return-sale-id" />
          {" "}
          <div id="return-items-summary" className="bg-dark-950 p-3 rounded-2xl border border-white/5 space-y-1"></div>
          <div>
            <label className="block text-slate-400 mb-1 font-bold">
              Return Reason
            </label>
            {" "}
            <textarea id="return-reason" required placeholder="Enter reason for return..." className="w-full bg-dark-950 border border-white/10 rounded-xl p-2.5 text-white h-20 focus:outline-none focus:border-rose-500"></textarea>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl cursor-pointer">
              Confirm Return
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closeReturnModal()" className="px-5 py-2.5 bg-dark-800 text-slate-300 rounded-xl cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
