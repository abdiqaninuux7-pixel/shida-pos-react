// SuperadminPage — converted from <section id="tab-superadmin"> (original line 1933).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function SuperadminPage() {
  return (
    <section id="tab-superadmin" className="tab-content hidden space-y-6 animate-fade">
      <div className="bg-dark-900 p-5 sm:p-6 rounded-3xl border border-gold-500/30 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-base font-black text-gold-400">
              <i className="fa-solid fa-crown mr-2"></i>
              SHIDA Platform Control Center
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Maamul ganacsiyada, subscriptions, lacagaha, users, amniga iyo caafimaadka platform-ka.
            </p>
          </div>
          {" "}
          <button type="button" data-legacy-onclick="window.refreshPlatformControlCenter()" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold hover:bg-white/10">
            <i className="fa-solid fa-rotate mr-1"></i>
            Refresh All
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-dark-950 border border-white/5 rounded-2xl p-4">
            <span className="text-[11px] text-slate-400">
              Active Businesses
            </span>
            <div id="pc-active-businesses" className="text-2xl font-black text-emerald-400 mt-1">
              —
            </div>
          </div>
          <div className="bg-dark-950 border border-white/5 rounded-2xl p-4">
            <span className="text-[11px] text-slate-400">
              Suspended / Expired
            </span>
            <div id="pc-suspended-businesses" className="text-2xl font-black text-rose-400 mt-1">
              —
            </div>
          </div>
          <div className="bg-dark-950 border border-white/5 rounded-2xl p-4">
            <span className="text-[11px] text-slate-400">
              Total Users
            </span>
            <div id="pc-total-users" className="text-2xl font-black text-sky-400 mt-1">
              —
            </div>
          </div>
          <div className="bg-dark-950 border border-white/5 rounded-2xl p-4">
            <span className="text-[11px] text-slate-400">
              Branches
            </span>
            <div id="pc-total-branches" className="text-2xl font-black text-amber-300 mt-1">
              —
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" id="pc-tabs">
          <button type="button" data-pc-tab="overview" data-legacy-onclick="window.showPlatformTab('overview')" className="pc-tab active">
            Overview
          </button>
          {" "}
          <button type="button" data-pc-tab="businesses" data-legacy-onclick="window.showPlatformTab('businesses')" className="pc-tab">
            Business Management
          </button>
          {" "}
          <button type="button" data-pc-tab="billing" data-legacy-onclick="window.showPlatformTab('billing')" className="pc-tab">
            {"Subscriptions & Billing"}
          </button>
          {" "}
          <button type="button" data-pc-tab="users" data-legacy-onclick="window.showPlatformTab('users')" className="pc-tab">
            All Users
          </button>
          {" "}
          <button type="button" data-pc-tab="support" data-legacy-onclick="window.showPlatformTab('support')" className="pc-tab">
            Support Access
          </button>
          {" "}
          <button type="button" data-pc-tab="health" data-legacy-onclick="window.showPlatformTab('health')" className="pc-tab">
            System Health
          </button>
          {" "}
          <button type="button" data-pc-tab="audit" data-legacy-onclick="window.showPlatformTab('audit')" className="pc-tab">
            Audit Logs
          </button>
          {" "}
          <button type="button" data-pc-tab="settings" data-legacy-onclick="window.showPlatformTab('settings')" className="pc-tab">
            Platform Settings
          </button>
        </div>
        <div id="platform-support-banner" className="rounded-xl border border-amber-400/40 bg-amber-400/10 text-amber-200 p-3 text-xs">
          <i className="fa-solid fa-shield-halved mr-1"></i>
          <b>
            Support View:
          </b>
          {" Ganacsiga la doortay ayaa la baarayaa. Ka bax Support marka baaritaanku dhammaado. "}
          <button type="button" data-legacy-onclick="window.endPlatformSupport()" className="float-right bg-amber-300 text-black font-black rounded-lg px-3 py-1">
            End Support
          </button>
        </div>
        <div id="pc-view-overview" className="pc-view space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="pc-panel">
              <div className="font-black text-slate-200 text-sm mb-1">
                Subscription Revenue
              </div>
              <div id="pc-revenue" className="text-2xl font-black text-amber-300">
                $0.00
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Paid subscription payments only; POS sales are not platform subscription revenue.
              </p>
            </div>
            <div className="pc-panel">
              <div className="font-black text-slate-200 text-sm mb-1">
                Platform Commission
              </div>
              <div id="pc-commission" className="text-2xl font-black text-gold-400">
                $0.00
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                15% default commission, calculated from recorded subscription payments.
              </p>
            </div>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Upcoming Expiry Alerts
            </h3>
            <div id="pc-expiry-alerts" className="text-xs text-slate-400">
              Loading...
            </div>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Quick Actions
            </h3>
            <div className="flex flex-wrap gap-2">
              <button className="pc-btn" data-legacy-onclick="window.showPlatformTab('businesses')">
                Manage Businesses
              </button>
              {" "}
              <button className="pc-btn" data-legacy-onclick="window.showPlatformTab('billing')">
                Record Subscription Payment
              </button>
              {" "}
              <button className="pc-btn" data-legacy-onclick="window.showPlatformTab('support')">
                Start Support Session
              </button>
              {" "}
              <button className="pc-btn" data-legacy-onclick="window.showPlatformTab('audit')">
                Review Audit Logs
              </button>
            </div>
          </div>
        </div>
        <div id="pc-view-businesses" className="pc-view hidden space-y-3">
          <div className="pc-panel space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-sm text-gold-300">
                <i className="fa-solid fa-building-circle-plus mr-2"></i>
                Create New Business
              </h3>
              <span className="text-[10px] text-emerald-300 font-bold">
                Super Admin only
              </span>
            </div>
            <form id="pc-create-business-form" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              <input id="pc-new-business-name" className="pc-input" placeholder="Business name" required minLength="2" />
              {" "}
              <select id="pc-new-business-base-currency" className="pc-input">
                <option value="USD">
                  Business base currency: USD
                </option>
                <option value="SLSH">
                  Business base currency: SLSH
                </option>
              </select>
              {" "}
              <input id="pc-new-business-main-branch" className="pc-input" placeholder="Initial branch name" required />
              {" "}
              <select id="pc-new-business-branch-currency" className="pc-input">
                <option value="USD">
                  Initial branch currency: USD
                </option>
                <option value="GBP">
                  Initial branch currency: GBP
                </option>
                <option value="SLSH">
                  Initial branch currency: SLSH
                </option>
              </select>
              {" "}
              <select id="pc-new-business-currencies" className="pc-input" multiple size="3" aria-label="Allowed currencies" defaultValue={["USD"]}>
                <option value="USD">
                  Allow USD
                </option>
                <option value="GBP">
                  Allow GBP
                </option>
                <option value="SLSH">
                  Allow SLSH
                </option>
              </select>
              {" "}
              <input id="pc-new-business-rate" className="pc-input" type="number" min="0.000001" step="any" defaultValue="11600" placeholder="USD to SLSH rate" required />
              {" "}
              <div className="sm:col-span-2 xl:col-span-3 flex flex-wrap items-center gap-2">
                <button className="pc-btn" type="submit">
                  <i className="fa-solid fa-plus mr-1"></i>
                  Create Business + Initial Branch
                </button>
                <span className="text-[10px] text-slate-400">
                  A new isolated business and its first branch will be created together.
                </span>
              </div>
            </form>
          </div>
          <div className="pc-panel space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-sm text-gold-300">
                <i className="fa-solid fa-shop mr-2"></i>
                Add Branch to Existing Business
              </h3>
              <span className="text-[10px] text-emerald-300 font-bold">
                Super Admin only
              </span>
            </div>
            <form id="pc-create-branch-form" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
              <select id="pc-new-branch-business" className="pc-input" required></select>
              {" "}
              <input id="pc-new-branch-name" className="pc-input" placeholder="Branch name" required />
              {" "}
              <input id="pc-new-branch-code" className="pc-input" placeholder="Branch code (optional)" />
              {" "}
              <select id="pc-new-branch-currency" className="pc-input">
                <option>
                  USD
                </option>
                <option>
                  GBP
                </option>
                <option>
                  SLSH
                </option>
              </select>
              {" "}
              <input id="pc-new-branch-address" className="pc-input" placeholder="Address (optional)" />
              {" "}
              <input id="pc-new-branch-phone" className="pc-input" placeholder="Phone (optional)" />
              {" "}
              <input id="pc-new-branch-rate" className="pc-input" type="number" min="0.000001" step="any" defaultValue="11600" placeholder="USD to SLSH rate" />
              {" "}
              <input id="pc-new-branch-gbp-rate" className="pc-input" type="number" min="0.000001" step="any" defaultValue="1.3366" placeholder="GBP to USD rate" />
              {" "}
              <select id="pc-new-branch-currencies" className="pc-input" multiple size="3" aria-label="Branch allowed currencies" defaultValue={["USD"]}>
                <option value="USD">
                  Allow USD
                </option>
                <option value="GBP">
                  Allow GBP
                </option>
                <option value="SLSH">
                  Allow SLSH
                </option>
              </select>
              {" "}
              <div className="sm:col-span-2 xl:col-span-3 flex items-center gap-2">
                <button className="pc-btn" type="submit">
                  <i className="fa-solid fa-plus mr-1"></i>
                  Create Branch
                </button>
              </div>
            </form>
            <div>
              <h4 className="font-bold text-xs mb-2">
                Branch Directory
              </h4>
              <div id="pc-branch-directory" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                <div className="text-xs text-slate-400">
                  Loading branches...
                </div>
              </div>
            </div>
          </div>
          <div className="pc-panel">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-black text-sm">
                All Registered Businesses
              </h3>
              <button className="pc-btn" data-legacy-onclick="window.loadPlatformBusinesses()">
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Business
                    </th>
                    <th>
                      Opened
                    </th>
                    <th>
                      Expiry
                    </th>
                    <th>
                      Users
                    </th>
                    <th>
                      Branches
                    </th>
                    <th>
                      Status
                    </th>
                    <th>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-business-rows">
                  <tr>
                    <td colSpan="7">
                      Loading...
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              {"Existing Expiry & Suspension Manager"}
            </h3>
            <p className="text-[11px] text-slate-400 mb-2">
              Keeps your current custom suspension notice, activation and expiry-date actions.
            </p>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Business ID
                    </th>
                    <th>
                      Name
                    </th>
                    <th>
                      Opened
                    </th>
                    <th>
                      Expiry
                    </th>
                    <th>
                      Status
                    </th>
                    <th>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody id="super-businesses-tbody">
                  <tr>
                    <td colSpan="6">
                      Loading...
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div id="pc-view-billing" className="pc-view hidden space-y-3">
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Subscription Plans
            </h3>
            <form id="pc-plan-form" className="grid grid-cols-1 sm:grid-cols-5 gap-2" data-legacy-onsubmit="window.savePlatformPlan(event)">
              <input id="pc-plan-name" className="pc-input" placeholder="Plan name" required />
              {" "}
              <input id="pc-plan-days" className="pc-input" type="number" min="1" placeholder="Duration days" required />
              {" "}
              <input id="pc-plan-price" className="pc-input" type="number" min="0" step="0.01" placeholder="Price" required />
              {" "}
              <select id="pc-plan-currency" className="pc-input">
                <option>
                  USD
                </option>
                <option>
                  GBP
                </option>
                <option>
                  SLSH
                </option>
              </select>
              {" "}
              <button className="pc-btn" type="submit">
                Save Plan
              </button>
            </form>
            <div className="overflow-x-auto mt-3">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Plan
                    </th>
                    <th>
                      Days
                    </th>
                    <th>
                      Price
                    </th>
                    <th>
                      Currency
                    </th>
                    <th>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-plan-rows"></tbody>
              </table>
            </div>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Record Subscription Payment
            </h3>
            <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2" data-legacy-onsubmit="window.recordPlatformPayment(event)">
              <select id="pc-pay-business" className="pc-input" required></select>
              <select id="pc-pay-plan" className="pc-input" required></select>
              {" "}
              <input id="pc-pay-amount" className="pc-input" type="number" min="0.01" step="0.01" placeholder="Amount" required />
              {" "}
              <select id="pc-pay-currency" className="pc-input">
                <option>
                  USD
                </option>
                <option>
                  GBP
                </option>
                <option>
                  SLSH
                </option>
              </select>
              {" "}
              <select id="pc-pay-method" className="pc-input">
                <option value="Cash">
                  Cash
                </option>
                <option value="Bank">
                  Bank
                </option>
                <option value="ZAAD">
                  ZAAD
                </option>
                <option value="eDahab">
                  eDahab
                </option>
                <option value="Card">
                  Card
                </option>
                <option value="Other">
                  Other
                </option>
              </select>
              {" "}
              <input id="pc-pay-reference" className="pc-input" placeholder="Payment reference (optional)" />
              {" "}
              <button className="pc-btn" type="submit">
                Save Paid Payment
              </button>
            </form>
            <p className="text-[10px] text-amber-200 mt-2">
              Only record a payment after it has actually been received. Plan prices are currently $0 in the database and should be configured before using the billing flow.
            </p>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              Payment Ledger
            </h3>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Date
                    </th>
                    <th>
                      Business
                    </th>
                    <th>
                      Amount
                    </th>
                    <th>
                      Platform Fee
                    </th>
                    <th>
                      Status
                    </th>
                    <th>
                      Reference
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-payment-rows"></tbody>
              </table>
            </div>
          </div>
        </div>
        <div id="pc-view-users" className="pc-view hidden space-y-3">
          <div className="pc-panel space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-sm text-gold-300">
                <i className="fa-solid fa-user-plus mr-2"></i>
                Invite User to a Business / Branch
              </h3>
              <span className="text-[10px] text-emerald-300 font-bold">
                Super Admin only
              </span>
            </div>
            <form id="pc-create-user-form" className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                <input id="pc-new-user-name" className="pc-input" placeholder="Full name" required minLength="2" />
                {" "}
                <input id="pc-new-user-email" className="pc-input" type="email" placeholder="Email address" required />
                {" "}
                <select id="pc-new-user-business" className="pc-input" required></select>
                {" "}
                <select id="pc-new-user-role" className="pc-input">
                  <option value="Cashier">
                    Cashier
                  </option>
                  <option value="Inventory Staff">
                    Inventory Staff
                  </option>
                  <option value="Admin">
                    Admin (business-wide role, still permission-scoped)
                  </option>
                </select>
              </div>
              <div>
                <div className="text-xs font-bold mb-2">
                  Assign branch access
                </div>
                <div id="pc-new-user-branches" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 text-xs">
                  <span className="text-slate-400">
                    Choose a business first.
                  </span>
                </div>
              </div>
              <div className="pc-panel !p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black">
                      User Permissions
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Permissions are saved per branch and enforced by Supabase RLS.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input id="pc-new-user-all-permissions" type="checkbox" defaultChecked />
                    {" Give all permissions"}
                  </label>
                </div>
                <div id="pc-new-user-permission-grid" className="hidden grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2"></div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="pc-btn" type="submit">
                  <i className="fa-solid fa-paper-plane mr-1"></i>
                  {"Send Invitation & Create User"}
                </button>
                <span className="text-[10px] text-slate-400">
                  The user receives an email invitation to set their own password.
                </span>
              </div>
            </form>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              All SHIDA Users
            </h3>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Name
                    </th>
                    <th>
                      Email
                    </th>
                    <th>
                      Role
                    </th>
                    <th>
                      Business
                    </th>
                    <th>
                      Branches
                    </th>
                    <th>
                      Access
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-user-rows">
                  <tr>
                    <td colSpan="5">
                      Loading...
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div id="pc-view-support" className="pc-view hidden space-y-3">
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              Audited Business Support Access
            </h3>
            <p className="text-[11px] text-slate-400 mb-3">
              {"Reason is required. Session expires in 30 minutes. Support mode keeps you signed in as Super Admin and does not request a business user's password."}
            </p>
            <form className="grid grid-cols-1 lg:grid-cols-3 gap-2" data-legacy-onsubmit="window.startPlatformSupport(event)">
              <select id="pc-support-business" className="pc-input" required></select>
              {" "}
              <input id="pc-support-reason" className="pc-input" minLength="8" placeholder="Reason for support access (required)" required />
              {" "}
              <button className="pc-btn" type="submit">
                Start Support Session
              </button>
            </form>
            <div id="pc-support-status" className="text-xs text-slate-400 mt-3">
              No active support session.
            </div>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              Recent Support Sessions
            </h3>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Business
                    </th>
                    <th>
                      Reason
                    </th>
                    <th>
                      Started
                    </th>
                    <th>
                      Expires
                    </th>
                    <th>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-support-rows"></tbody>
              </table>
            </div>
          </div>
          <p className="text-[10px] text-amber-200">
            Support access keeps the Super Admin identity, expires after 30 minutes, and uses database-level write guards plus storage upload restrictions for the selected business. It is a read-only diagnostic context, not password impersonation.
          </p>
        </div>
        <div id="pc-view-health" className="pc-view hidden space-y-3">
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Live Connection Checks
            </h3>
            <div id="pc-health-results" className="space-y-2 text-xs text-slate-300">
              <div>
                Checking...
              </div>
            </div>
          </div>
          <div className="pc-panel space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-black text-sm">
                  Supabase Usage Monitor
                </h3>
                <p className="text-[10px] text-slate-400 mt-1">
                  Database/storage measurements plus clearly labelled storage-request estimates; official billed egress remains separately verified.
                </p>
              </div>
              {" "}
              <button id="pc-usage-refresh" className="pc-btn" type="button" data-legacy-onclick="window.loadPlatformUsage(true)">
                ↻ Refresh Usage Now
              </button>
            </div>
            <div id="pc-usage-status" className="text-xs text-slate-400">
              Usage data has not been loaded yet.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  Official Monthly Egress
                </div>
                <div id="pc-usage-official" className="text-xl font-black text-amber-300 mt-1">
                  Not entered
                </div>
                <div className="text-[10px] text-slate-500">
                  Verified value from Supabase Usage
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  Remaining Against SHIDA Limit
                </div>
                <div id="pc-usage-remaining" className="text-xl font-black text-emerald-300 mt-1">
                  —
                </div>
                <div className="text-[10px] text-slate-500">
                  Based on your configured limit
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  Database Size
                </div>
                <div id="pc-usage-db" className="text-xl font-black text-sky-300 mt-1">
                  —
                </div>
                <div className="text-[10px] text-slate-500">
                  Measured directly from PostgreSQL
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  Storage Size
                </div>
                <div id="pc-usage-storage" className="text-xl font-black text-sky-300 mt-1">
                  —
                </div>
                <div id="pc-usage-objects" className="text-[10px] text-slate-500">
                  Object count unavailable
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  Estimated Storage Egress · Last 24h
                </div>
                <div id="pc-usage-storage-egress" className="text-xl font-black text-amber-300 mt-1">
                  Not measured
                </div>
                <div className="text-[10px] text-slate-500">
                  Requests × known object size; estimate only
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="text-[10px] text-slate-400">
                  API Requests · Last 24h
                </div>
                <div id="pc-usage-api-requests" className="text-xl font-black text-sky-300 mt-1">
                  Not measured
                </div>
                <div id="pc-usage-storage-requests" className="text-[10px] text-slate-500">
                  Storage requests unavailable
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3 space-y-2">
              <div className="flex justify-between gap-2 text-xs">
                <b>
                  Monthly Egress Limit
                </b>
                <span id="pc-usage-limit-label">
                  5 GB
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div id="pc-usage-progress" className="h-full rounded-full bg-emerald-400" style={{width: "0%"}}></div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[10px] text-slate-400">
                <span id="pc-usage-percent">
                  Official usage not entered
                </span>
                <span id="pc-usage-daily-target-label">
                  Daily target: 40 MB
                </span>
              </div>
              <p className="text-[10px] text-amber-200">
                Important: Supabase does not expose the complete billed unified-egress total through the database metrics feed. Enter the official value from your Supabase Usage page below. Storage egress shown above is a separate estimate from request logs, not the full project egress.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 p-3 space-y-2">
              <h4 className="text-xs font-black">
                {"Monitoring Settings & Verified Usage"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                <label className="text-[10px] text-slate-400">
                  SHIDA monthly limit (GB)
                  <input id="pc-usage-limit-input" className="pc-input mt-1" type="number" min="0.1" max="100000" step="0.1" defaultValue="5" />
                </label>
                {" "}
                <label className="text-[10px] text-slate-400">
                  Combined daily target (MB)
                  <input id="pc-usage-target-input" className="pc-input mt-1" type="number" min="1" max="100000" step="1" defaultValue="40" />
                </label>
                {" "}
                <label className="text-[10px] text-slate-400">
                  Official monthly egress (GB)
                  <input id="pc-usage-official-input" className="pc-input mt-1" type="number" min="0" max="100000" step="0.001" placeholder="Enter from Supabase" />
                </label>
                {" "}
                <label className="text-[10px] text-slate-400">
                  Official cached egress (GB)
                  <input id="pc-usage-cached-input" className="pc-input mt-1" type="number" min="0" max="100000" step="0.001" placeholder="Optional" />
                </label>
              </div>
              {" "}
              <button className="pc-btn" type="button" data-legacy-onclick="window.savePlatformUsageConfig()">
                Save Monitoring Settings
              </button>
              {" "}
              <p className="text-[10px] text-slate-500">
                Official egress is manually entered from Supabase Dashboard → Organization Usage. The limit and 40 MB/day target are SHIDA monitoring targets, not automatically detected plan quotas.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h4 className="text-xs font-black">
                  Recent Usage Snapshots
                </h4>
                <span className="text-[10px] text-slate-500">
                  Up to 30 refresh records
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="pc-table">
                  <thead>
                    <tr>
                      <th>
                        Collected
                      </th>
                      <th>
                        Database
                      </th>
                      <th>
                        Storage
                      </th>
                      <th>
                        Storage Egress · 24h
                      </th>
                      <th>
                        API Requests · 24h
                      </th>
                    </tr>
                  </thead>
                  <tbody id="pc-usage-history">
                    <tr>
                      <td colSpan="5">
                        No usage snapshots yet.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div id="pc-usage-setup-note" className="text-[10px] text-amber-200"></div>
            {" "}
            <a className="text-xs text-sky-300 underline" target="_blank" rel="noopener" href="https://supabase.com/dashboard/project/wunbmdmqfjcjdgtqdony">
              Open Supabase Project Dashboard
            </a>
          </div>
        </div>
        <div id="pc-view-audit" className="pc-view hidden">
          <div className="pc-panel">
            <div className="flex justify-between gap-2 mb-3">
              <h3 className="font-black text-sm">
                Super Admin Audit Trail
              </h3>
              <button className="pc-btn" data-legacy-onclick="window.loadPlatformAuditLogs()">
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="pc-table">
                <thead>
                  <tr>
                    <th>
                      Date
                    </th>
                    <th>
                      Action
                    </th>
                    <th>
                      Target
                    </th>
                    <th>
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody id="pc-audit-rows"></tbody>
              </table>
            </div>
          </div>
        </div>
        <div id="pc-view-settings" className="pc-view hidden space-y-3">
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-3">
              Platform Settings
            </h3>
            <form className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-legacy-onsubmit="window.savePlatformSettings(event)">
              <label className="text-xs text-slate-300">
                Platform name
                <input id="pc-setting-name" className="pc-input mt-1" defaultValue="SHIDA POS" />
              </label>
              {" "}
              <label className="text-xs text-slate-300">
                Commission (%)
                <input id="pc-setting-commission" className="pc-input mt-1" type="number" min="0" max="100" step="0.01" defaultValue="15" />
              </label>
              {" "}
              <label className="text-xs text-slate-300">
                Default currency
                <select id="pc-setting-currency" className="pc-input mt-1">
                  <option>
                    USD
                  </option>
                  <option>
                    GBP
                  </option>
                  <option>
                    SLSH
                  </option>
                </select>
              </label>
              {" "}
              <label className="text-xs text-slate-300">
                Maintenance message
                <input id="pc-setting-maint-message" className="pc-input mt-1" placeholder="Optional notice" />
              </label>
              {" "}
              <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-2">
                <input id="pc-setting-maintenance" type="checkbox" />
                {" Enable maintenance mode (settings flag only; does not yet block logins)"}
              </label>
              {" "}
              <div className="sm:col-span-2">
                <button className="pc-btn" type="submit">
                  Save Platform Settings
                </button>
              </div>
            </form>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              Notifications
            </h3>
            <p className="text-xs text-slate-400">
              Expiry reminders are displayed in the Overview for 7, 3 and 1 day windows. Automatic WhatsApp/SMS sending requires a secured scheduled server function and provider credentials.
            </p>
          </div>
          <div className="pc-panel">
            <h3 className="font-black text-sm mb-2">
              WhatsApp Configuration
            </h3>
            <p className="text-xs text-slate-400">
              Use the existing WhatsApp Settings page to configure branch phone numbers. The page and WhatsApp actions are preserved in this file.
            </p>
            <button className="pc-btn mt-2" data-legacy-onclick="window.switchTab('whatsapp-settings')">
              Open WhatsApp Settings
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
