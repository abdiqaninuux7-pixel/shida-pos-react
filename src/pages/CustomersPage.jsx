// CustomersPage — converted from <section id="tab-customers"> (original line 1802).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function CustomersPage() {
  return (
    <section id="tab-customers" className="tab-content hidden space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 rounded-3xl border border-white/5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-sm font-bold">
          <i className="fa-solid fa-users text-gold-500"></i>
          {" Customer Profiles History"}
        </h2>
        <div className="relative max-w-xs w-full">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gold-400 text-xs"></i>
          {" "}
          <input type="text" id="customer-search-input" data-legacy-oninput="renderCustomersTable()" placeholder="Search by name or phone..." className="w-full bg-dark-950 border border-white/10 rounded-xl pl-9 pr-4 py-1.5 text-xs text-white focus:outline-none focus:border-gold-500" />
        </div>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
            <tr>
              <th className="p-3">
                Customer Name
              </th>
              <th className="p-3">
                Phone
              </th>
              <th className="p-3 text-center">
                Total Visits
              </th>
              <th className="p-3 text-right">
                Total Spent (branch currency)
              </th>
              <th className="p-3">
                Last Items
              </th>
            </tr>
          </thead>
          <tbody id="customers-table-body" className="divide-y divide-white/5 text-slate-300"></tbody>
        </table>
      </div>
    </section>
  );
}
