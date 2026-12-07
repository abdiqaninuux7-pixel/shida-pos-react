// InventoryPage — converted from <section id="tab-inventory"> (original line 1639).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function InventoryPage() {
  return (
    <section id="tab-inventory" className="tab-content hidden space-y-4 animate-fade">
      <div className="flex justify-between items-center bg-dark-900 p-4 rounded-3xl border border-white/5">
        <h2 className="text-sm font-bold">
          <i className="fa-solid fa-boxes-stacked text-gold-500"></i>
          {" Inventory & Items"}
        </h2>
        <div className="flex items-center gap-2">
          <button data-legacy-onclick="openCategoryManager()" id="manage-categories-btn" className="bg-white/5 border border-gold-400/30 text-gold-300 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
            <i className="fa-solid fa-tags"></i>
            {" Manage Categories"}
          </button>
          <button data-legacy-onclick="openAddProductModal()" id="inv-add-btn" className="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
            <i className="fa-solid fa-plus"></i>
            {" Add New"}
          </button>
        </div>
      </div>
      <div id="inventory-out-of-stock-banner" className="hidden bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-rose-300 text-xs font-bold">
          <i className="fa-solid fa-circle-exclamation"></i>
          <span>
            OUT OF STOCK — Alaabta gebi ahaan dhammaatay
          </span>
          <span id="inventory-out-of-stock-count" className="bg-rose-500/20 px-2 py-1 rounded-lg">
            0
          </span>
        </div>
        {" "}
        <button type="button" data-legacy-onclick="clearInventoryOutOfStockFilter()" className="text-xs font-bold text-gold-300 hover:text-gold-200 underline">
          Show All Products
        </button>
      </div>
      <div className="bg-dark-900 rounded-3xl border border-white/5 overflow-hidden shadow-xl" id="inventory-table-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-850 text-slate-400 uppercase font-semibold border-b border-white/5">
              <tr>
                <th className="p-3">
                  Item Name
                </th>
                <th className="p-3">
                  Category
                </th>
                <th className="p-3 text-right">
                  Cost ($)
                </th>
                <th className="p-3 text-right">
                  Price ($)
                </th>
                <th className="p-3 text-center">
                  Stock
                </th>
                <th className="p-3 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody id="inventory-table-body" className="divide-y divide-white/5 text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
