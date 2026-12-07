// ShidaCustomerDetail — converted from <div id="shida-customer-detail"> (original line 6434).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ShidaCustomerDetail() {
  return (
    <div id="shida-customer-detail" className="fixed inset-0 z-[90] hidden items-center justify-center p-4" style={{background: "rgba(0,0,0,.78)", backdropFilter: "blur(12px)"}}>
      <div className="rg-customer-glass w-full max-w-3xl max-h-[88vh] overflow-hidden rounded-2xl text-white">
        <div className="flex items-center justify-between gap-3 p-5 border-b border-white/10">
          <div>
            <div className="text-xs text-amber-400 font-bold uppercase tracking-widest">
              Customer Profile
            </div>
            <h2 id="rg-customer-title" className="text-xl font-black mt-1">
              Customer
            </h2>
            <p id="rg-customer-phone" className="text-sm text-slate-300 mt-1"></p>
          </div>
          {" "}
          <button data-legacy-onclick="window.closeShidaCustomerDetail()" className="rounded-xl px-4 py-2 bg-white/10 hover:bg-white/20 font-bold">
            Close ✕
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-xs text-slate-400">
              Total visits
            </div>
            <div id="rg-customer-visits" className="text-xl font-black text-amber-400">
              $0
            </div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-xs text-slate-400">
              Total spent
            </div>
            <div id="rg-customer-spent" className="text-xl font-black text-amber-400">
              $0.00
            </div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-xs text-slate-400">
              Items purchased
            </div>
            <div id="rg-customer-items-count" className="text-xl font-black text-amber-400">
              0
            </div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-xs text-slate-400">
              Last purchase
            </div>
            <div id="rg-customer-last" className="text-sm font-bold text-slate-200">
              —
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 overflow-auto max-h-[48vh]">
          <h3 className="font-bold mb-3">
            <i className="fa-solid fa-bag-shopping text-amber-400 mr-2"></i>
            Purchase history
          </h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr>
                <th className="p-3">
                  Date
                </th>
                <th className="p-3">
                  Receipt
                </th>
                <th className="p-3">
                  Items
                </th>
                <th className="p-3 text-right">
                  Total
                </th>
              </tr>
            </thead>
            <tbody id="rg-customer-purchases"></tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
