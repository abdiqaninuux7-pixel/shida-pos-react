// ProductDetailModal — converted from <div id="product-detail-modal"> (original line 2392).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ProductDetailModal() {
  return (
    <div id="product-detail-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-gold-500/40 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl relative space-y-4 animate-fade" id="product-detail-modal-content">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="font-bold text-sm text-gold-400" id="detail-prod-title">
            Product Details
          </h3>
          {" "}
          <button data-legacy-onclick="closeProductDetailModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div className="space-y-3">
          <div className="aspect-square w-full rounded-2xl overflow-hidden bg-dark-950 flex items-center justify-center border border-white/10">
            <img id="detail-prod-img" className="w-full h-full object-cover" data-legacy-onerror="this.onerror=null;this.src=window.shidaNoImageData||''" />
          </div>
          <div className="bg-dark-950 p-4 rounded-2xl border border-white/5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">
                Category:
              </span>
              <span id="detail-prod-cat" className="font-bold text-gold-400 uppercase"></span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                {"Size & Color:"}
              </span>
              <span id="detail-prod-sizecolor" className="font-bold text-white"></span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                Available Stock:
              </span>
              <span id="detail-prod-stock" className="font-bold font-mono text-emerald-400"></span>
            </div>
            <div id="detail-prod-original-row" className="hidden flex justify-between">
              <span className="text-slate-400">
                Regular Price:
              </span>
              <span id="detail-prod-original-price" className="font-mono discount-old-price"></span>
            </div>
            <div className="flex justify-between border-t border-white/5 pt-2">
              <span className="text-slate-400">
                Selling Price:
              </span>
              <span id="detail-prod-price" className="font-mono font-bold text-gold-400 text-sm"></span>
            </div>
            <div id="detail-prod-min-row" className="hidden flex justify-between border-t border-white/5 pt-2">
              <span className="text-slate-400">
                Minimum Selling Price:
              </span>
              <span id="detail-prod-min-price" className="font-mono font-bold text-emerald-400"></span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <button id="detail-add-cart-btn" data-legacy-onclick="" className="flex-1 gold-gradient text-black font-extrabold py-3 rounded-xl text-xs shadow cursor-pointer flex items-center justify-center gap-2">
            <i className="fa-solid fa-cart-plus"></i>
            {" Add to Cart"}
          </button>
          {" "}
          <button data-legacy-onclick="closeProductDetailModal()" className="px-5 py-3 bg-dark-800 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
