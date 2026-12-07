// ExpenseModal — converted from <div id="expense-modal"> (original line 2505).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ExpenseModal() {
  return (
    <div id="expense-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-5 shadow-2xl">
        <h3 className="font-bold text-sm text-gold-400 mb-3">
          Add Expense
        </h3>
        <form data-legacy-onsubmit="saveExpense(event)" className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">
              Description
            </label>
            <input type="text" id="exp-desc" required className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label id="exp-amount-label" className="block text-slate-400 mb-1">
                Amount (USD)
              </label>
              <input type="number" step="any" id="exp-amount" required className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">
                Currency
              </label>
              <select id="exp-currency" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-gold-400 font-bold"></select>
            </div>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-bold">
              Payment Method
            </label>
            <select id="exp-method" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white">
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
          <div>
            <label className="block text-slate-400 mb-1 font-bold">
              Payment Source / Type
            </label>
            {" "}
            <select id="exp-source" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-gold-400 font-bold">
              <option value="Cash Account">
                💵 Cash Account (Sanduqa)
              </option>
              {" "}
              <option value="Merchant (Zaad/Edahab)">
                📱 Merchant (Zaad / Edahab)
              </option>
            </select>
          </div>
          <div className="pt-2 flex gap-2">
            <button type="submit" className="flex-1 gold-gradient text-black font-bold py-2 rounded-xl cursor-pointer">
              Save
            </button>
            <button type="button" data-legacy-onclick="closeExpenseModal()" className="px-4 py-2 bg-dark-800 rounded-xl cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
