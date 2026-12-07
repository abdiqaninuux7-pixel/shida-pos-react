// PosPage — converted from <section id="tab-pos"> (original line 1533).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PosPage() {
  return (
    <section id="tab-pos" className="tab-content hidden animate-fade">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="bg-dark-900 p-3.5 rounded-3xl border border-white/5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="relative flex-1 max-w-sm">
              <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-400 text-xs"></i>
              {" "}
              <input type="text" id="pos-search-input" data-legacy-oninput="renderCatalog()" placeholder="Raadi shaadh, suudh, kabo, size, ID..." className="w-full bg-dark-950 border border-white/10 rounded-2xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-gold-500 transition placeholder:text-slate-500" />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full" id="pos-category-chips"></div>
          </div>
          {/* 7-COLUMNS GRID LAYOUT */}
          <div className="overflow-y-auto max-h-[calc(100vh-230px)] pr-1">
            <div id="pos-product-grid" className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5"></div>
          </div>
        </div>
        {/* Daily Shift moved to the top of the POS right column */}
        <div className="lg:col-span-4 flex flex-col gap-3 min-h-0">
          <div className="bg-dark-900 rounded-2xl border border-gold-500/25 px-3.5 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-calendar-check text-gold-400"></i>
                  {" "}
                  <h3 className="font-bold text-xs text-white">
                    Daily Shift
                  </h3>
                  {" "}
                  <span id="pos-shift-badge" className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                    No Shift
                  </span>
                </div>
                <div id="pos-shift-summary" className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-300"></div>
              </div>
              <div id="pos-shift-action-container" className="shrink-0 flex gap-2"></div>
            </div>
          </div>
          {/* Cart Section */}
          <div className="bg-dark-900 rounded-3xl border border-white/10 flex flex-col shadow-2xl overflow-hidden lg:sticky lg:top-3 lg:h-[calc(100vh-225px)] lg:min-h-[480px]">
            <div className="p-3.5 bg-dark-850 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center font-bold text-xs">
                  <i className="fa-solid fa-cart-shopping"></i>
                </div>
                <div>
                  <h2 className="font-bold text-xs">
                    Sales Cart
                  </h2>
                  <p className="text-[9px] text-slate-400" id="cart-item-count">
                    0 items
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select id="pos-currency-select" data-legacy-onchange="onPosCurrencyChange(this.value)" className="max-w-[100px] bg-dark-950 border border-gold-500/30 rounded-lg px-2 py-1.5 text-[10px] text-gold-300 font-bold"></select>
                <button data-legacy-onclick="clearCart()" className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded-lg cursor-pointer">
                  <i className="fa-solid fa-trash-can mr-1"></i>
                  {" Clear"}
                </button>
              </div>
            </div>
            <div className="p-3 bg-dark-950/60 border-b border-white/5 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" id="customer-name" placeholder="Customer Name" className="bg-dark-850 border border-white/10 rounded-xl px-3 py-2" />
                {" "}
                <input type="text" id="customer-phone" placeholder="Phone Number" className="bg-dark-850 border border-white/10 rounded-xl px-3 py-2" />
              </div>
            </div>
            <div id="cart-items-container" className="overflow-y-auto p-3 space-y-2 flex-1 min-h-[130px] lg:min-h-0 max-h-[42vh] lg:max-h-none"></div>
            <div className="p-3 bg-dark-850 border-t border-gold-500/20 space-y-2.5 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,.18)]">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>
                    Subtotal:
                  </span>
                  <span id="cart-subtotal" className="font-semibold font-mono">
                    $0.00
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span id="cart-discount-label">
                    Discount (USD):
                  </span>
                  {" "}
                  <input type="number" id="cart-discount" data-legacy-oninput="renderCart()" defaultValue="0" min="0" step="any" className="w-20 bg-dark-950 border border-white/10 rounded-lg px-2 py-1 text-right text-xs text-gold-400 font-bold font-mono" />
                </div>
                <div className="flex justify-between items-center text-sm font-bold pt-1.5 border-t border-white/10">
                  <span>
                    Total:
                  </span>
                  {" "}
                  <span id="cart-grand-total" className="text-xl gold-text font-black font-mono">
                    $0.00
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1 w-full">
                <button id="checkout-btn-Receipt" data-legacy-onclick="openCashTypeModal('Receipt')" className="bg-gold-600 hover:bg-gold-700 text-black font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5">
                  <i className="fa-solid fa-receipt mb-0.5"></i>
                  {" Receipt"}
                </button>
                {" "}
                <button id="checkout-btn-Invoice" data-legacy-onclick="openCashTypeModal('Invoice')" className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5">
                  <i className="fa-solid fa-file-invoice mb-0.5"></i>
                  {" Invoice"}
                </button>
                {" "}
                <button id="checkout-btn-Quotation" data-legacy-onclick="openCashTypeModal('Quotation')" className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5">
                  <i className="fa-solid fa-file-lines mb-0.5"></i>
                  {" Quotation"}
                </button>
                {" "}
                <button id="checkout-btn-Debt" data-legacy-onclick="processDebtCheckout()" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5">
                  <i className="fa-solid fa-hand-holding-dollar mb-0.5"></i>
                  {" Debt"}
                </button>
                {" "}
                <button data-legacy-onclick="clearCart()" className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-[10px] flex flex-col items-center justify-center shadow cursor-pointer transition hover:-translate-y-0.5">
                  <i className="fa-solid fa-circle-xmark mb-0.5"></i>
                  {" Clear"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
