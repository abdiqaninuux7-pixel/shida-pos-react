// AddProductModal — converted from <div id="add-product-modal"> (original line 2442).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function AddProductModal() {
  return (
    <div id="add-product-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-lg w-full rounded-3xl p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <h3 className="font-bold text-sm text-gold-400 mb-3" id="product-modal-title">
          Add Item
        </h3>
        <form data-legacy-onsubmit="saveProduct(event)" className="space-y-3 text-xs" id="product-form">
          <input type="hidden" id="prod-edit-id" />
          {" "}
          <div>
            <label className="block text-slate-400 mb-1">
              Category (Qaybta)
            </label>
            {" "}
            <select id="prod-category" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white">
              <option value="">
                Loading categories...
              </option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">
                Size (Cabirka)
              </label>
              <input type="text" id="prod-size" placeholder="e.g. 48/50, L, XL" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
            </div>
            <div id="prod-color-field">
              <label className="block text-slate-400 mb-1">
                Color (Midabka)
              </label>
              <input type="text" id="prod-color" placeholder="e.g. Navy, Black" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
            </div>
          </div>
          <div id="prod-name-container">
            <label className="block text-slate-400 mb-1">
              Item Name
            </label>
            <input type="text" id="prod-name" required className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
          </div>
          <div id="product-stock-fields" className="space-y-3">
            <div className="grid grid-cols-2 gap-3" id="prod-stock-cost-container">
              <div>
                <label className="block text-slate-400 mb-1">
                  Initial Branch Stock
                </label>
                <input type="number" id="prod-stock" min="0" defaultValue="20" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
                <p className="text-[10px] text-amber-300 mt-1">
                  Tirada hadda jirta ee alaabtan ee branch-kan.
                </p>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  Cost Price (USD base)
                </label>
                <input type="number" step="any" id="prod-cost" min="0" defaultValue="0" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
                <p className="text-[10px] text-slate-500 mt-1">
                  Qiimaha saxda ah waxaa lagu xaqiijinayaa Purchase.
                </p>
              </div>
            </div>
            <div id="prod-variant-panel" className="rounded-2xl border border-gold-500/25 bg-white/[.035] p-3 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <b className="text-gold-300">
                    Multiple Colors / Options
                  </b>
                  <small className="block text-[10px] text-slate-400 mt-0.5">
                    One shared image and price · separate stock per option
                  </small>
                </span>
                {" "}
                <input type="checkbox" id="prod-has-variants" data-legacy-onchange="toggleProductVariantMode(this.checked)" className="w-4 h-4 accent-amber-400" />
              </label>
              {" "}
              <div id="prod-variants-editor" className="hidden space-y-2">
                <div className="grid grid-cols-[minmax(0,1fr)_92px_32px] gap-2 text-[10px] text-slate-500 font-bold">
                  <span>
                    OPTION NAME
                  </span>
                  <span className="text-center">
                    STOCK
                  </span>
                  <span></span>
                </div>
                <div id="prod-variants-rows" className="space-y-2"></div>
                {" "}
                <button type="button" data-legacy-onclick="addProductVariantRow()" className="w-full border border-dashed border-gold-500/40 hover:border-gold-400 text-gold-300 py-2 rounded-xl font-bold transition">
                  <i className="fa-solid fa-plus mr-1"></i>
                  {" Add Color / Option"}
                </button>
                {" "}
                <div className="flex justify-between items-center border-t border-white/10 pt-2">
                  <span className="text-slate-400">
                    Total option stock
                  </span>
                  <b id="prod-variants-total" className="text-emerald-400 font-mono text-sm">
                    0
                  </b>
                </div>
                <p className="text-[10px] text-slate-500">
                  Each option has its own stock. The product image and selling price are shared by all options.
                </p>
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">
                Product Image (Supabase Storage)
              </label>
              <input type="file" id="prod-file-input" accept="image/jpeg,image/png,image/webp,image/gif" data-legacy-onchange="handleProductFile(event)" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-400" />
              <input type="hidden" id="prod-image" defaultValue="" />
              <p className="text-[10px] text-slate-500 mt-1">
                JPG, PNG, WEBP ama GIF · Ugu badnaan 5 MB
              </p>
            </div>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">
              Minimum Selling Price ($) [Optional]
            </label>
            <input type="number" step="any" id="prod-min-price" min="0" placeholder="e.g. 12.00" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
          </div>
          <div id="prod-price-container">
            <label className="block text-gold-400 font-bold mb-1">
              Selling Price (USD base)
            </label>
            <input type="number" step="any" id="prod-price" min="0" required className="w-full bg-dark-950 border border-gold-500/40 rounded-xl px-3 py-2 text-gold-400 font-bold" />
          </div>
          <div id="product-discount-panel" className="rounded-2xl border border-gold-500/20 bg-white/[.035] p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-gold-300">
                  Product Discount
                </div>
                <div className="text-[10px] text-slate-400">
                  Manual control · Apply to each unit
                </div>
              </div>
              {" "}
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <span id="prod-discount-status-label" className="text-[10px] font-bold text-slate-400">
                  OFF
                </span>
                {" "}
                <input type="checkbox" id="prod-discount-active" data-legacy-onchange="updateProductDiscountPreview()" className="w-4 h-4 accent-amber-400" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prod-discount-type" className="block text-slate-400 mb-1">
                  Discount Type
                </label>
                <select id="prod-discount-type" data-legacy-onchange="updateProductDiscountPreview()" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white">
                  <option value="percentage">
                    Percentage (%)
                  </option>
                  <option value="fixed">
                    Fixed Amount ($)
                  </option>
                </select>
              </div>
              <div>
                <label htmlFor="prod-discount-value" className="block text-slate-400 mb-1">
                  Discount Value
                </label>
                <input type="number" id="prod-discount-value" min="0" step="any" defaultValue="0" data-legacy-oninput="updateProductDiscountPreview()" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white" />
              </div>
            </div>
            <div className="rounded-xl bg-black/20 border border-white/5 px-3 py-2.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>
                  Regular price
                </span>
                <span id="prod-discount-regular">
                  $0.00
                </span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-[10px] text-slate-300">
                  Discounted price
                </span>
                <strong id="prod-discount-preview" className="text-base font-black text-gold-300">
                  $0.00
                </strong>
              </div>
              <p id="prod-discount-warning" className="hidden text-[10px] text-rose-400 font-bold mt-1.5"></p>
            </div>
          </div>
          <div className="pt-3 flex gap-2">
            <button type="submit" id="product-save-btn" className="flex-1 gold-gradient text-black font-extrabold py-2.5 rounded-xl cursor-pointer flex items-center justify-center gap-2">
              Save
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closeAddProductModal()" className="px-4 py-2.5 bg-dark-800 text-slate-300 rounded-xl cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
