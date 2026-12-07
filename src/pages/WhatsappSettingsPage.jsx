// WhatsappSettingsPage — converted from <section id="tab-whatsapp-settings"> (original line 2139).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function WhatsappSettingsPage() {
  return (
    <section id="tab-whatsapp-settings" className="tab-content hidden space-y-6 animate-fade">
      <div className="bg-dark-900 border border-emerald-500/20 rounded-3xl p-5 sm:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-emerald-300">
              <i className="fa-brands fa-whatsapp mr-2"></i>
              WhatsApp Management Center
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Diiwaangeli lambarka WhatsApp-ka rasmiga ah ee branch kasta. Lambarrada hadda waad ka tagi kartaa madhan oo mar dambe ayaad gelin kartaa.
            </p>
          </div>
          {" "}
          <button type="button" data-legacy-onclick="window.loadShidaWhatsAppSettings(true)" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10">
            <i className="fa-solid fa-rotate mr-1"></i>
            Refresh
          </button>
        </div>
      </div>
      <div id="shida-whatsapp-summary" className="grid grid-cols-1 sm:grid-cols-3 gap-3"></div>
      <div id="shida-whatsapp-branch-cards" className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-dark-900 border border-white/5 rounded-2xl p-5 text-xs text-slate-400">
          <i className="fa-solid fa-spinner fa-spin mr-2"></i>
          Loading branch settings...
        </div>
      </div>
      <div className="bg-dark-900 border border-white/5 rounded-2xl p-4 sm:p-5 space-y-2">
        <h3 className="text-xs font-black text-gold-300">
          <i className="fa-solid fa-circle-info mr-1.5"></i>
          How it works
        </h3>
        <p className="text-[11px] leading-5 text-slate-400">
          SHIDA POS wuxuu adeegsanayaa WhatsApp Click-to-Chat. Badhanku wuxuu diyaarinayaa chat iyo fariin; shaqaaluhu ayaa fariinta hubinaya oo Send riixaya. Fariimaha automatic-ka ah waxay u baahan yihiin WhatsApp Business Platform/API oo gooni loo dejiyo.
        </p>
        <p className="text-[11px] leading-5 text-slate-400">
          Lambarka halkan lagu kaydiyo waa contact number-ka branch-ka. Marka shaqaaluhu fariin u dirayo macmiil, WhatsApp wuxuu ku furayaa lambarka macmiilka; sender-ku wuxuu noqonayaa WhatsApp account-ka ku jira qalabka shaqaalaha.
        </p>
      </div>
    </section>
  );
}
