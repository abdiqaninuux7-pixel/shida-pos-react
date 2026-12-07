// ConfirmShiftModal — converted from <div id="confirm-shift-modal"> (original line 2614).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ConfirmShiftModal() {
  return (
    <div id="confirm-shift-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 text-center animate-fade">
        <h3 className="font-extrabold text-base">
          Close Daily Register
        </h3>
        <p className="text-xs text-slate-300">
          Are you sure you want to close this daily register / shift?
        </p>
        <div className="flex gap-2 pt-2">
          <button data-legacy-onclick="closeConfirmShiftModal()" className="flex-1 bg-dark-800 py-2.5 rounded-xl text-xs cursor-pointer">
            Cancel
          </button>
          <button data-legacy-onclick="executeCloseDailyShift()" className="flex-1 bg-rose-600 py-2.5 rounded-xl text-xs font-bold cursor-pointer">
            Yes, Close
          </button>
        </div>
      </div>
    </div>
  );
}
