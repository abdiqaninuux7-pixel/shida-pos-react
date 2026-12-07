// SuspensionMsgModal — converted from <div id="suspension-msg-modal"> (original line 2164).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function SuspensionMsgModal() {
  return (
    <div id="suspension-msg-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-gold-500/40 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="font-bold text-sm text-gold-400">
            <i className="fa-solid fa-message mr-1.5"></i>
            {" Custom Suspension Notice"}
          </h3>
          {" "}
          <button data-legacy-onclick="closeSuspensionMsgModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <form data-legacy-onsubmit="saveCustomSuspensionMessage(event)" className="space-y-3 text-xs">
          <input type="hidden" id="suspend-biz-id" />
          {" "}
          <div>
            <label className="block text-slate-400 mb-1 font-bold">
              Warning / Suspension Message for User
            </label>
            {" "}
            <textarea id="suspend-custom-msg" required className="w-full bg-dark-950 border border-white/10 rounded-xl p-3 text-white h-24 focus:outline-none focus:border-gold-500 font-medium"></textarea>
            {" "}
            <p className="text-[10px] text-slate-500 mt-1">
              This message will appear prominently on the login block screen for this specific business.
            </p>
          </div>
          <div className="pt-2 flex gap-2">
            <button type="submit" className="flex-1 gold-gradient text-black font-extrabold py-2.5 rounded-xl text-xs shadow cursor-pointer">
              {"Save & Suspend"}
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closeSuspensionMsgModal()" className="px-4 py-2.5 bg-dark-800 text-slate-300 rounded-xl text-xs cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
