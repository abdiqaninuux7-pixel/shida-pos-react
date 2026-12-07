// ShiftPrintModal — converted from <div id="shift-print-modal"> (original line 2661).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ShiftPrintModal() {
  return (
    <div id="shift-print-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-white text-slate-900 max-w-sm w-full rounded-3xl p-6 shadow-2xl relative" id="shift-print-area">
        <div className="text-center pb-3 border-b border-dashed border-slate-300 space-y-1">
          <h3 className="font-black text-base text-gold-800" id="print-shift-title">
            DAILY REGISTER REPORT
          </h3>
          <p className="text-[10px] text-slate-500 font-bold uppercase">
            Fashion • Beauty • Lifestyle
          </p>
          <p className="text-[10px] text-slate-500 font-mono" id="shift-print-date"></p>
          <p className="text-[10px] font-bold text-gold-700" id="shift-print-meta"></p>
        </div>
        <div className="py-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span>
              Total Sales:
            </span>
            <span id="shift-print-count" className="font-bold"></span>
          </div>
          <div className="py-2 border-t border-dashed border-slate-200">
            <div className="font-bold text-[11px] mb-1">
              Items Sold Summary:
            </div>
            <div id="shift-print-items-list" className="space-y-1 max-h-32 overflow-y-auto"></div>
          </div>
          <div className="space-y-1 pt-2 border-t border-dashed border-slate-300 font-bold text-xs">
            <div className="flex justify-between">
              <span>
                GRAND TOTAL SALES:
              </span>
              <span id="shift-print-grand-total" className="text-gold-700 font-mono">
                $0.00
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                TOTAL PAID/COLLECTED:
              </span>
              <span id="shift-print-total-paid" className="text-gold-700 font-mono">
                $0.00
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                TOTAL DEBT:
              </span>
              <span id="shift-print-total-debt" className="text-rose-600 font-mono">
                $0.00
              </span>
            </div>
          </div>
          <div className="flex justify-between font-bold text-sm pt-2 border-t border-dashed border-slate-300">
            <span>
              Total Revenue:
            </span>
            <span id="shift-print-revenue" className="text-gold-700 font-mono"></span>
          </div>
        </div>
        <div className="mt-4 flex gap-2 no-print">
          <button data-legacy-onclick="window.print()" className="flex-1 bg-gold-600 text-black font-bold py-2 rounded-xl text-xs cursor-print">
            Print
          </button>
          {" "}
          <button data-legacy-onclick="closeShiftPrintModal()" className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
