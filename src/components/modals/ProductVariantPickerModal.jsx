// ProductVariantPickerModal — converted from <div id="product-variant-picker-modal"> (original line 2420).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ProductVariantPickerModal() {
  return (
    <div id="product-variant-picker-modal" className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-xl hidden items-center justify-center p-4">
      <div className="liquid-panel border border-gold-400/25 text-white max-w-md w-full rounded-3xl p-5 shadow-2xl animate-fade max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div>
            <p className="text-[10px] uppercase tracking-[.2em] text-gold-300 font-bold">
              Choose an option
            </p>
            <h3 id="variant-picker-product-name" className="font-black text-lg mt-1">
              Product
            </h3>
          </div>
          {" "}
          <button type="button" data-legacy-onclick="closeProductVariantPicker()" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Select the color / option the customer wants. Available stock is shown for each one.
        </p>
        <div id="variant-picker-options" className="space-y-2"></div>
        {" "}
        <button type="button" data-legacy-onclick="closeProductVariantPicker()" className="w-full mt-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-bold">
          Cancel
        </button>
      </div>
    </div>
  );
}
