// AppMain — converted from <div id="app-main"> (original line 1400).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
import AppHeader from './AppHeader';
import DashboardPage from '../../pages/DashboardPage';
import ClosedShiftsPage from '../../pages/ClosedShiftsPage';
import PosPage from '../../pages/PosPage';
import PurchasesPage from '../../pages/PurchasesPage';
import InventoryPage from '../../pages/InventoryPage';
import TransfersPage from '../../pages/TransfersPage';
import SalesPage from '../../pages/SalesPage';
import CustomersPage from '../../pages/CustomersPage';
import DebtsPage from '../../pages/DebtsPage';
import ExpensesPage from '../../pages/ExpensesPage';
import ReportsPage from '../../pages/ReportsPage';
import AccountingPage from '../../pages/AccountingPage';
import SuperadminPage from '../../pages/SuperadminPage';
import WhatsappSettingsPage from '../../pages/WhatsappSettingsPage';

export default function AppMain() {
  return (
    <div id="app-main">
      <AppHeader />
      <main className="flex-1 p-3 sm:p-5 max-w-[1650px] w-full mx-auto pb-20 xl:pb-6">
        {/* TAB 0: DASHBOARD */}
        <DashboardPage />
        {/* Dedicated Closed Shifts sidebar page */}
        <ClosedShiftsPage />
        {/* TAB 1: POS */}
        <PosPage />
        {/* PURCHASES MODULE */}
        <PurchasesPage />
        {/* TAB 2: INVENTORY */}
        <InventoryPage />
        {/* STOCK TRANSFERS: requests require Admin/SuperAdmin approval */}
        <TransfersPage />
        {/* TAB 3: SALES HISTORY */}
        <SalesPage />
        {/* TAB 4: CUSTOMERS */}
        <CustomersPage />
        {/* TAB 5: DEBTS */}
        <DebtsPage />
        {/* TAB 6: EXPENSES */}
        <ExpensesPage />
        {/* TAB 7: REPORTS WITH MONTH & YEAR FILTER */}
        <ReportsPage />
        {/* SHIDA ACCOUNTING WORKSPACE */}
        <AccountingPage />
        {/* SHIDA PLATFORM CONTROL CENTER: Super Admin only */}
        <SuperadminPage />
        {/* WHATSAPP MANAGEMENT CENTER: SuperAdmin configures branch-specific official numbers */}
        <WhatsappSettingsPage />
      </main>
    </div>
  );
}
