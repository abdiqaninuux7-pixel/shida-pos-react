// ProductDeleteConfirmModal — converted from <div id="product-delete-confirm-modal"> (original line 2623).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ProductDeleteConfirmModal() {
  return (
    <div id="product-delete-confirm-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-rose-500/40 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 text-center animate-fade">
        <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto text-xl">
          <i className="fa-solid fa-triangle-exclamation"></i>
        </div>
        <h3 className="font-extrabold text-base text-rose-400">
          Delete / Archive Product
        </h3>
        <p className="text-xs text-slate-300">
          Are you sure you want to delete or archive this product?
        </p>
        <p id="del-prod-name-display" className="text-xs font-bold text-gold-400 font-mono bg-dark-950 p-2 rounded-xl border border-white/5"></p>
        <div className="flex gap-2 pt-2">
          <button data-legacy-onclick="executeProductDelete()" className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer">
            Delete / Archive
          </button>
          {" "}
          <button data-legacy-onclick="closeProductDeleteConfirmModal()" className="flex-1 bg-dark-800 hover:bg-dark-850 text-slate-300 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
