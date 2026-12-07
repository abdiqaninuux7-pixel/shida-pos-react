// ChangePassModal — converted from <div id="change-pass-modal"> (original line 2524).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ChangePassModal() {
  return (
    <div id="change-pass-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-5 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h3 className="font-bold text-sm text-gold-400">
            Change Password
          </h3>
          {" "}
          <button data-legacy-onclick="closeChangePasswordModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <form data-legacy-onsubmit="saveNewPassword(event)" className="space-y-3 text-xs" autoComplete="off">
          <div>
            <label htmlFor="current-password" className="block text-slate-400 mb-1">
              Current Password (Password-kii Hore)
            </label>
            {" "}
            <div className="relative">
              <input type="password" id="current-password" required autoComplete="current-password" placeholder="Geli password-ka hadda" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 pr-11 text-white font-mono" />
              <button type="button" data-legacy-onclick="toggleChangePasswordVisibility('current-password',this)" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-gold-400" aria-label="Show current password" title="Show password">
                <i className="fa-regular fa-eye"></i>
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="new-password" className="block text-slate-400 mb-1">
              New Password (Password Cusub)
            </label>
            {" "}
            <div className="relative">
              <input type="password" id="new-password" required autoComplete="new-password" minLength="6" placeholder="Geli password cusub" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 pr-11 text-white font-mono" />
              <button type="button" data-legacy-onclick="toggleChangePasswordVisibility('new-password',this)" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-gold-400" aria-label="Show new password" title="Show password">
                <i className="fa-regular fa-eye"></i>
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="block text-slate-400 mb-1">
              Confirm New Password (Xaqiiji Password-ka Cusub)
            </label>
            {" "}
            <div className="relative">
              <input type="password" id="confirm-new-password" required autoComplete="new-password" minLength="6" placeholder="Mar kale geli password-ka cusub" className="w-full bg-dark-950 border border-white/10 rounded-xl px-3 py-2 pr-11 text-white font-mono" />
              <button type="button" data-legacy-onclick="toggleChangePasswordVisibility('confirm-new-password',this)" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-gold-400" aria-label="Show confirmation password" title="Show password">
                <i className="fa-regular fa-eye"></i>
              </button>
            </div>
          </div>
          <p className="text-[10px] text-slate-500">
            Password-ka cusub ugu yaraan 6 xaraf ha ahaado, labada meelood ee cusubna waa inay isku mid noqdaan.
          </p>
          <div className="pt-2 flex gap-2">
            <button type="submit" id="change-password-submit" className="flex-1 gold-gradient text-black font-bold py-2 rounded-xl cursor-pointer">
              Update Password
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closeChangePasswordModal()" className="px-4 py-2 bg-dark-800 rounded-xl cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
