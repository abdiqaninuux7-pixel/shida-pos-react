// CategoryManagerModal — converted from <div id="category-manager-modal"> (original line 2432).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function CategoryManagerModal() {
  return (
    <div id="category-manager-modal" className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-gold-400/20 text-white max-w-md w-full rounded-3xl p-5 shadow-2xl max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-black text-base text-gold-300">
              Manage Categories
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              Categories sync across all devices in this business.
            </p>
          </div>
          <button type="button" data-legacy-onclick="closeCategoryManager()" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div id="category-view-only-note" className="hidden rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-200 px-3 py-2 text-xs mb-4">
          Super Admin view: categories are shown for the selected business. Editing is disabled in support mode.
        </div>
        <form id="category-add-form" data-legacy-onsubmit="addProductCategory(event)" className="flex gap-2 mb-4">
          <input id="new-category-name" maxLength="60" required placeholder="New category name..." className="min-w-0 flex-1 bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white" />
          <button className="gold-gradient text-black font-extrabold rounded-xl px-4 text-xs" type="submit">
            Add
          </button>
        </form>
        <div id="category-manager-list" className="space-y-2">
          <p className="text-xs text-slate-500">
            Loading...
          </p>
        </div>
        <p id="category-manager-help" className="text-[10px] text-slate-500 mt-4">
          A category in use by products cannot be deleted. Reassign those products first.
        </p>
      </div>
    </div>
  );
}
