// DebtConfirmModal — converted from <div id="debt-confirm-modal"> (original line 2310).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function DebtConfirmModal() {
  return (
    <div id="debt-confirm-modal" className="fixed inset-0 z-[100] hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xl" data-legacy-onclick="if(event.target===this) closeDebtConfirmation(false)">
      <div className="debt-confirm-panel relative w-full max-w-xl overflow-hidden rounded-[30px] border border-amber-300/30 p-6 sm:p-8 text-white shadow-[0_25px_100px_rgba(0,0,0,.65)] animate-fade" role="dialog" aria-modal="true" aria-labelledby="debt-confirm-title">
        <div className="absolute -top-24 -left-20 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl pointer-events-none"></div>
        {" "}
        <button type="button" data-legacy-onclick="closeDebtConfirmation(false)" aria-label="Close" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[.07] text-slate-300 hover:bg-white/15 hover:text-white">
          <i className="fa-solid fa-xmark"></i>
        </button>
        {" "}
        <div className="relative z-[1] text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-300/25 to-amber-600/10 text-amber-300 shadow-[0_0_35px_rgba(212,160,23,.18)]">
            <i className="fa-solid fa-hand-holding-dollar text-2xl"></i>
          </div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.28em] text-amber-300/80">
            SHIDA · PAYMENT DECISION
          </p>
          <h3 id="debt-confirm-title" className="mt-2 text-2xl sm:text-3xl font-black tracking-tight">
            {"Debt "}
            <span className="text-amber-300">
              Confirmation
            </span>
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-300">
            Ma hubtaa inaad iibkan u diiwaangeliso deyn? Haddii aad doorato Haa, lacagta waxaa lagu dari doonaa daynta macmiilka.
          </p>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/25 p-4 text-left backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400/10 text-amber-300">
                <i className="fa-solid fa-cart-shopping"></i>
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sale Total
                </p>
                <p id="debt-confirm-total" className="mt-0.5 text-xl font-black text-amber-300 tabular-nums">
                  $0.00
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:border-l sm:border-white/10 sm:pl-4">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-400/10 text-blue-300">
                <i className="fa-solid fa-user"></i>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Customer
                </p>
                <p id="debt-confirm-customer" className="mt-0.5 truncate text-sm font-bold text-white">
                  Customer
                </p>
              </div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button type="button" data-legacy-onclick="closeDebtConfirmation(false)" className="group rounded-2xl border border-white/15 bg-white/[.055] px-5 py-4 text-left transition hover:border-white/30 hover:bg-white/10">
              <span className="flex items-center gap-2 text-base font-extrabold text-white">
                <i className="fa-regular fa-circle-xmark text-slate-300"></i>
                {" Maya"}
              </span>
              <span className="mt-1 block pl-6 text-[11px] text-slate-400">
                Ka noqo deynta oo ku noqo iibka
              </span>
            </button>
            {" "}
            <button type="button" data-legacy-onclick="closeDebtConfirmation(true)" className="rounded-2xl border border-amber-200/60 bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 px-5 py-4 text-left text-slate-950 shadow-[0_8px_28px_rgba(212,160,23,.24)] transition hover:-translate-y-0.5 hover:brightness-110">
              <span className="flex items-center gap-2 text-base font-black">
                <i className="fa-solid fa-circle-check"></i>
                {" Haa, Deyn ku diiwaangeli"}
              </span>
              <span className="mt-1 block pl-6 text-[11px] font-semibold text-slate-800/80">
                Diiwaangeli iibkan inuu yahay deyn
              </span>
            </button>
          </div>
          <p className="mt-4 text-[10px] text-slate-500">
            <i className="fa-solid fa-shield-halved mr-1"></i>
            {" Hubi macmiilka iyo wadarta ka hor intaadan xaqiijin."}
          </p>
        </div>
      </div>
    </div>
  );
}
