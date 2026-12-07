// TransfersPage — converted from <section id="tab-transfers"> (original line 1661).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function TransfersPage() {
  return (
    <section id="tab-transfers" className="tab-content hidden space-y-4 animate-fade">
      <div className="bg-dark-900 p-4 sm:p-5 rounded-3xl border border-gold-500/20 shadow-xl flex flex-col sm:flex-row justify-between gap-3 sm:items-center">
        <div>
          <h2 className="text-base font-black text-gold-300">
            <i className="fa-solid fa-right-left mr-2"></i>
            Stock Transfers
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Wareejinta alaabtu waxay marka hore sugaysaa oggolaanshaha Admin/SuperAdmin. Stock-ga lama jarayo ilaa la Approve-gareeyo.
          </p>
        </div>
        <div className="text-xs bg-dark-950 border border-white/10 rounded-xl px-3 py-2">
          <div className="text-slate-500 uppercase tracking-wide text-[9px] font-bold">
            Current transfer route
          </div>
          <div className="font-extrabold text-white mt-1">
            <span id="transfer-from-branch-label">
              —
            </span>
            {" "}
            <i className="fa-solid fa-arrow-right text-gold-400 mx-1"></i>
            {" "}
            <span id="transfer-to-branch-label">
              —
            </span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <div className="xl:col-span-2 bg-dark-900 rounded-3xl border border-white/5 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-extrabold text-sm">
              Request a Transfer
            </h3>
            {" "}
            <span className="text-[10px] text-gold-300 bg-gold-500/10 border border-gold-500/20 rounded-full px-2.5 py-1">
              All 4 users
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-dark-950 rounded-xl p-3 border border-white/5">
              <div className="text-slate-500 mb-1">
                Sending branch
              </div>
              <div id="transfer-from-branch-card" className="font-bold text-white">
                —
              </div>
            </div>
            <div className="bg-dark-950 rounded-xl p-3 border border-white/5">
              <div className="text-slate-500 mb-1">
                Receiving branch
              </div>
              <div id="transfer-to-branch-card" className="font-bold text-gold-300">
                —
              </div>
            </div>
          </div>
          <p id="transfer-branch-help" className="text-[11px] text-slate-500">
            Cashier-ku wuxuu codsi ka diri karaa branch-kiisa. Admin/SuperAdmin ayaa dib u eegaya qiimaha iyo tirada.
          </p>
          <div className="space-y-2">
            <label htmlFor="transfer-product-select" className="block text-xs font-bold text-slate-300">
              Product to transfer
            </label>
            {" "}
            <select id="transfer-product-select" data-legacy-onchange="window.updateShidaTransferVariantOptions()" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-3 text-white text-xs focus:border-gold-400 outline-none">
              <option value="">
                Loading branch products...
              </option>
            </select>
          </div>
          <div id="transfer-variant-wrap" className="space-y-2 hidden">
            <label htmlFor="transfer-variant-select" className="block text-xs font-bold text-slate-300">
              Size / Variant
            </label>
            {" "}
            <select id="transfer-variant-select" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-3 text-white text-xs focus:border-gold-400 outline-none">
              <option value="">
                Select variant
              </option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="transfer-quantity" className="block text-xs font-bold text-slate-300">
              Quantity to request
            </label>
            {" "}
            <input id="transfer-quantity" type="number" min="0.001" step="0.001" defaultValue="1" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-3 text-white text-xs focus:border-gold-400 outline-none" />
            {" "}
            <div id="transfer-available-stock" className="text-[10px] text-slate-500">
              Choose a product to see available stock.
            </div>
          </div>
          {" "}
          <button type="button" data-legacy-onclick="window.addShidaTransferDraftItem()" className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold rounded-xl py-3 text-xs">
            <i className="fa-solid fa-plus mr-1.5"></i>
            Add Item to Request
          </button>
          {" "}
          <div className="border-t border-white/10 pt-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">
                Requested items
              </span>
              <span id="transfer-draft-count" className="text-[10px] text-slate-400">
                0 items
              </span>
            </div>
            <div id="transfer-draft-items" className="space-y-2 text-xs">
              <div className="text-center text-slate-500 py-4 bg-dark-950 rounded-xl">
                No items added yet.
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="transfer-notes" className="block text-xs font-bold text-slate-300">
              Notes (optional)
            </label>
            {" "}
            <textarea id="transfer-notes" rows="2" maxLength="500" placeholder="Reason for transfer or delivery note..." className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs focus:border-gold-400 outline-none resize-y"></textarea>
          </div>
          {" "}
          <button id="transfer-submit-btn" type="button" data-legacy-onclick="window.submitShidaStockTransfer()" className="w-full gold-gradient text-black font-black rounded-xl py-3 text-xs disabled:opacity-50" disabled>
            <i className="fa-solid fa-paper-plane mr-1.5"></i>
            Submit for Admin Approval
          </button>
          {" "}
          <p className="text-[10px] text-amber-300/80 leading-relaxed">
            Codsiga marka hore Admin/SuperAdmin ayaa eegaya. Wuxuu beddeli karaa Cost Price iyo Selling Price-ka branch-ka qaadanaya. Stock-ga lagama jarayo ilaa la oggolaado.
          </p>
        </div>
        <div className="xl:col-span-3 bg-dark-900 rounded-3xl border border-white/5 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="font-extrabold text-sm">
                {"Transfer Requests & History"}
              </h3>
              <p className="text-[10px] text-slate-500 mt-1">
                Codsiyada sugaya, kuwa la oggolaaday, la diiday iyo kuwa la helay.
              </p>
            </div>
            {" "}
            <button type="button" data-legacy-onclick="window.loadShidaStockTransfers()" className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-3 py-2 text-[11px] font-bold">
              <i className="fa-solid fa-rotate mr-1"></i>
              Refresh
            </button>
          </div>
          <div className="flex flex-wrap gap-2 text-[10px]">
            <span className="px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300">
              Pending Approval
            </span>
            {" "}
            <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300">
              Approved / In Transit
            </span>
            {" "}
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
              Received
            </span>
            {" "}
            <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300">
              Rejected
            </span>
          </div>
          <div id="stock-transfer-history" className="space-y-3">
            <div className="text-center text-slate-500 py-8 text-xs">
              <i className="fa-solid fa-spinner fa-spin mr-2"></i>
              Loading transfer requests...
            </div>
          </div>
        </div>
      </div>
      <div id="shida-transfer-approve-modal" className="hidden fixed inset-0 z-[121] bg-black/80 backdrop-blur-sm items-center justify-center p-3 sm:p-6">
        <div className="bg-dark-900 border border-violet-500/30 rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-violet-300">
                <i className="fa-solid fa-clipboard-check mr-2"></i>
                {"Review & Approve Transfer"}
              </h3>
              <p id="transfer-approve-subtitle" className="text-xs text-slate-400 mt-1"></p>
            </div>
            {" "}
            <button type="button" data-legacy-onclick="window.closeShidaApproveTransferModal()" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-100 rounded-xl p-3 text-[11px] leading-relaxed">
            Hubi tirada iyo qiimayaasha. Waxaad beddeli kartaa Cost Price iyo Selling Price labadaba. Marka aad Approve samayso, product-ka branch-ka qaadanaya si otomaatig ah ayaa loo abuuraa haddii uusan jirin, stock-gana waxaa laga jarayaa branch-ka diraya.
          </div>
          <div id="transfer-approve-price-list" className="space-y-3"></div>
          <div className="flex flex-col sm:flex-row gap-2 justify-end pt-2 border-t border-white/10">
            <button type="button" data-legacy-onclick="window.closeShidaApproveTransferModal()" className="bg-white/5 border border-white/10 text-slate-300 font-bold rounded-xl px-4 py-3 text-xs">
              Back
            </button>
            {" "}
            <button id="transfer-approve-submit-btn" type="button" data-legacy-onclick="window.submitShidaApproveTransfer()" className="bg-violet-400 hover:bg-violet-300 text-slate-950 font-black rounded-xl px-5 py-3 text-xs disabled:opacity-50">
              <i className="fa-solid fa-check-double mr-1.5"></i>
              {"Approve & Dispatch Stock"}
            </button>
          </div>
        </div>
      </div>
      <div id="shida-transfer-receive-modal" className="hidden fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm items-center justify-center p-3 sm:p-6">
        <div className="bg-dark-900 border border-emerald-500/25 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-emerald-300">
                <i className="fa-solid fa-box-open mr-2"></i>
                Confirm Stock Received
              </h3>
              <p id="transfer-receive-subtitle" className="text-xs text-slate-400 mt-1"></p>
            </div>
            {" "}
            <button type="button" data-legacy-onclick="window.closeShidaTransferReceiveModal()" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div id="transfer-receive-mapping-list" className="space-y-3"></div>
          <div className="flex flex-col sm:flex-row gap-2 justify-end pt-2 border-t border-white/10">
            <button type="button" data-legacy-onclick="window.closeShidaTransferReceiveModal()" className="bg-white/5 border border-white/10 text-slate-300 font-bold rounded-xl px-4 py-3 text-xs">
              Back
            </button>
            {" "}
            <button id="transfer-receive-submit-btn" type="button" data-legacy-onclick="window.submitShidaReceiveTransfer()" className="bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black rounded-xl px-5 py-3 text-xs">
              <i className="fa-solid fa-check mr-1.5"></i>
              {"Confirm Received & Add Stock"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
