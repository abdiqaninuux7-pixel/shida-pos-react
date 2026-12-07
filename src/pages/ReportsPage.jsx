// ReportsPage — converted from <section id="tab-reports"> (original line 1850).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function ReportsPage() {
  return (
    <section id="tab-reports" className="tab-content hidden space-y-4 animate-fade">
      <div className="bg-dark-900 p-6 rounded-3xl border border-white/5 space-y-4" id="reports-print-area">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-sm font-bold">
            {"Branch Profit & Loss Reports"}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Month Selector */}
            {" "}
            <select id="reports-month-select" data-legacy-onchange="renderReports()" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-1.5 text-white font-medium">
              <option value="all">
                All Months
              </option>
              {" "}
              <option value="0">
                January
              </option>
              {" "}
              <option value="1">
                February
              </option>
              {" "}
              <option value="2">
                March
              </option>
              {" "}
              <option value="3">
                April
              </option>
              {" "}
              <option value="4">
                May
              </option>
              {" "}
              <option value="5">
                June
              </option>
              {" "}
              <option value="6">
                July
              </option>
              {" "}
              <option value="7">
                August
              </option>
              {" "}
              <option value="8">
                September
              </option>
              {" "}
              <option value="9">
                October
              </option>
              {" "}
              <option value="10">
                November
              </option>
              {" "}
              <option value="11">
                December
              </option>
            </select>
            {" "}
            {/* Year Selector */}
            {" "}
            <select id="reports-year-select" data-legacy-onchange="renderReports()" className="bg-dark-950 border border-white/10 rounded-xl px-3 py-1.5 text-white font-medium">
              <option value="all">
                All Years
              </option>
              {" "}
              <option value="2024">
                2024
              </option>
              {" "}
              <option value="2025">
                2025
              </option>
              {" "}
              <option value="2026">
                2026
              </option>
              {" "}
              <option value="2027">
                2027
              </option>
            </select>
            {" "}
            <button data-legacy-onclick="window.printShidaSection('reports-print-area')" className="gold-gradient text-black font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer">
              <i className="fa-solid fa-print"></i>
              {" Print Report"}
            </button>
          </div>
        </div>
        <div id="reports-summary" className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs"></div>
        <div className="bg-dark-950 p-6 rounded-2xl border border-white/5 h-60 sm:h-72 relative">
          <canvas id="reportsBarChart"></canvas>
        </div>
      </div>
    </section>
  );
}
