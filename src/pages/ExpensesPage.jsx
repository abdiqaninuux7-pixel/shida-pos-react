// ExpensesPage — converted from <section id="tab-expenses"> (original line 1834).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ExpensesPage() {
  return (
    <section id="tab-expenses" className="tab-content hidden space-y-4 animate-fade">
      <div className="flex justify-between items-center bg-dark-900 p-4 rounded-3xl border border-white/5">
        <h2 className="text-sm font-bold">
          Store Expenses
        </h2>
        {" "}
        <button data-legacy-onclick="openExpenseModal()" className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-xs cursor-pointer">
          <i className="fa-solid fa-plus"></i>
          {" Add Expense"}
        </button>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
            <tr>
              <th className="p-3">
                Description
              </th>
              <th className="p-3">
                Source / Payment
              </th>
              <th className="p-3 text-right">
                Amount (transaction currency)
              </th>
              <th className="p-3">
                Date
              </th>
            </tr>
          </thead>
          <tbody id="expenses-table-body" className="divide-y divide-white/5 text-slate-300"></tbody>
        </table>
      </div>
    </section>
  );
}
