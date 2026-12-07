// ReceiptModal — converted from <div id="receipt-modal"> (original line 2360).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ReceiptModal() {
  return (
    <div id="receipt-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-white text-slate-900 max-w-sm w-full rounded-3xl p-6 shadow-2xl relative" id="receipt-modal-content">
        <div className="text-center pb-3 border-b border-dashed border-slate-300 space-y-1">
          <img data-shida-logo="" alt="SHIDA logo" loading="lazy" decoding="async" className="mx-auto mb-2 hidden h-16 max-w-40 object-contain" />
          {" "}
          <h3 className="brand-font font-black text-lg text-gold-700" id="rcpt-title-type">
            SHIDA STORE
          </h3>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
            Fashion • Beauty • Lifestyle
          </p>
          <p className="text-[10px] text-slate-500 font-mono" id="rcpt-date"></p>
        </div>
        <div className="py-3 text-xs space-y-1 border-b border-dashed border-slate-300">
          <div className="flex justify-between">
            <span>
              Type:
            </span>
            <span id="rcpt-doc-type" className="font-bold text-gold-700">
              Receipt
            </span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span>
              Receipt #:
            </span>
            <span className="flex items-center gap-2">
              <span id="rcpt-id" className="font-mono font-bold"></span>
              <button type="button" data-legacy-onclick="window.copyShidaReceiptId()" className="text-[9px] font-bold text-blue-600 underline print:hidden">
                Copy
              </button>
            </span>
          </div>
          <div className="flex justify-between">
            <span>
              Customer:
            </span>
            <span id="rcpt-customer" className="font-bold"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Phone:
            </span>
            <span id="rcpt-phone" className="font-bold"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Served by:
            </span>
            <span id="rcpt-staff" className="font-bold"></span>
          </div>
        </div>
        <div className="py-3 max-h-40 overflow-y-auto space-y-2 text-xs" id="rcpt-items-list"></div>
        <div className="pt-3 border-t border-dashed border-slate-300 space-y-1 text-xs">
          <div className="flex justify-between">
            <span>
              Subtotal:
            </span>
            <span id="rcpt-subtotal" className="font-mono"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Discount:
            </span>
            <span id="rcpt-discount" className="font-mono"></span>
          </div>
          <div className="flex justify-between font-bold">
            <span>
              Grand Total:
            </span>
            <span id="rcpt-total" className="font-mono text-sm text-gold-700"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Payment:
            </span>
            <span id="rcpt-payment" className="font-bold"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Paid:
            </span>
            <span id="rcpt-paid" className="font-mono"></span>
          </div>
          <div className="flex justify-between">
            <span>
              Balance / Debt:
            </span>
            <span id="rcpt-balance" className="font-mono font-bold"></span>
          </div>
        </div>
        <div className="text-center pt-4 text-[10px] text-slate-500">
          Thank you for shopping with Shida!
        </div>
        <div className="mt-4 flex gap-2 no-print">
          <button data-legacy-onclick="window.print()" className="flex-1 bg-gold-600 text-black font-bold py-2 rounded-xl text-xs cursor-pointer">
            Print
          </button>
          {" "}
          <button data-legacy-onclick="closeReceiptModal()" className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
