// DebtsPage — converted from <section id="tab-debts"> (original line 1821).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function DebtsPage() {
  return (
    <section id="tab-debts" className="tab-content hidden space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5">
        <h2 className="text-sm font-bold">
          <i className="fa-solid fa-hand-holding-dollar text-gold-500"></i>
          {" Debts Management"}
        </h2>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
            <tr>
              <th className="p-3">
                Receipt / ID
              </th>
              <th className="p-3">
                Customer Name
              </th>
              <th className="p-3">
                Phone
              </th>
              <th className="p-3">
                Purchased Items
              </th>
              <th className="p-3 text-right">
                Balance (transaction currency)
              </th>
              <th className="p-3 text-center">
                Date
              </th>
              <th className="p-3 text-center">
                Actions
              </th>
            </tr>
          </thead>
          <tbody id="debts-table-body" className="divide-y divide-white/5 text-slate-300"></tbody>
        </table>
      </div>
    </section>
  );
}
