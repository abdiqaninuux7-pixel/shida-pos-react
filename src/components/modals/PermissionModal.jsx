// PermissionModal — converted from <div id="permission-modal"> (original line 2552).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function PermissionModal() {
  return (
    <div id="permission-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-rose-500/40 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl text-center space-y-3 animate-fade">
        <h3 className="font-extrabold text-base text-rose-400">
          Awood Ma Leh
        </h3>
        <p className="text-xs text-slate-300">
          Awood waxaas uma lihid!
        </p>
        {" "}
        <button data-legacy-onclick="document.getElementById('permission-modal')?.classList.add('hidden'); document.getElementById('permission-modal')?.classList.remove('flex');" className="w-full bg-dark-800 py-2 rounded-xl text-xs font-bold cursor-pointer">
          Waan Fahmay
        </button>
      </div>
    </div>
  );
}
