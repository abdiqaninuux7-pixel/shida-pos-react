// CalculatorModal — converted from <div id="calculator-modal"> (original line 2185).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function CalculatorModal() {
  return (
    <div id="calculator-modal" className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm hidden items-center justify-center p-4">
      <div className="bg-dark-900 border border-gold-500/40 text-white max-w-xs w-full rounded-3xl p-5 shadow-2xl space-y-4 animate-fade">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <h3 className="font-bold text-xs text-gold-400">
            <i className="fa-solid fa-calculator mr-1"></i>
            {" Calculator"}
          </h3>
          {" "}
          <button type="button" data-legacy-onclick="closeCalculatorModal()" className="text-slate-400 hover:text-white cursor-pointer">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div className="space-y-3">
          <input type="text" id="calc-display" readOnly className="w-full bg-dark-950 border border-white/10 rounded-xl px-4 py-3 text-right font-mono text-xl text-gold-400 font-bold focus:outline-none" defaultValue="0" />
          {" "}
          <div className="grid grid-cols-4 gap-2 text-xs font-bold">
            <button type="button" data-legacy-onclick="calcClear()" className="p-3 bg-rose-500/20 text-rose-400 rounded-xl hover:bg-rose-500/30">
              C
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('/')" className="p-3 bg-dark-850 text-gold-400 rounded-xl hover:bg-white/10">
              ÷
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('*')" className="p-3 bg-dark-850 text-gold-400 rounded-xl hover:bg-white/10">
              ×
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcBack()" className="p-3 bg-dark-850 text-amber-400 rounded-xl hover:bg-white/10">
              <i className="fa-solid fa-delete-left"></i>
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('7')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              7
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('8')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              8
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('9')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              9
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('-')" className="p-3 bg-dark-850 text-gold-400 rounded-xl hover:bg-white/10">
              -
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('4')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              4
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('5')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              5
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('6')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              6
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('+')" className="p-3 bg-dark-850 text-gold-400 rounded-xl hover:bg-white/10">
              +
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('1')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              1
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('2')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              2
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('3')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              3
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcCompute()" className="row-span-2 p-3 gold-gradient text-black rounded-xl flex items-center justify-center font-extrabold text-base shadow">
              =
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('0')" className="col-span-2 p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              0
            </button>
            {" "}
            <button type="button" data-legacy-onclick="calcAppend('.')" className="p-3 bg-dark-950 rounded-xl hover:bg-white/10">
              .
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
