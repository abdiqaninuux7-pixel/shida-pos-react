// SHIDA POS — root component. Renders the full static layout once; the legacy
// runtime (src/legacy/loader.js) then attaches the original business logic.
import { useEffect } from 'react';
import LoginScreen from './components/auth/LoginScreen';
import MobileSidebarOverlay from './components/layout/MobileSidebarOverlay';
import Sidebar from './components/layout/Sidebar';
import AppMain from './components/layout/AppMain';
import SuspensionMsgModal from './components/modals/SuspensionMsgModal';
import CalculatorModal from './components/modals/CalculatorModal';
import CashtypeModal from './components/modals/CashtypeModal';
import RegisterModal from './components/modals/RegisterModal';
import DebtConfirmModal from './components/modals/DebtConfirmModal';
import ReceiptModal from './components/modals/ReceiptModal';
import ProductDetailModal from './components/modals/ProductDetailModal';
import ProductVariantPickerModal from './components/modals/ProductVariantPickerModal';
import CategoryManagerModal from './components/modals/CategoryManagerModal';
import AddProductModal from './components/modals/AddProductModal';
import ExpenseModal from './components/modals/ExpenseModal';
import ChangePassModal from './components/modals/ChangePassModal';
import PermissionModal from './components/modals/PermissionModal';
import PayDebtModal from './components/modals/PayDebtModal';
import DebtHistoryModal from './components/modals/DebtHistoryModal';
import ConfirmShiftModal from './components/modals/ConfirmShiftModal';
import ProductDeleteConfirmModal from './components/modals/ProductDeleteConfirmModal';
import ReturnModal from './components/modals/ReturnModal';
import ShiftPrintModal from './components/modals/ShiftPrintModal';
import PurchaseModal from './components/modals/PurchaseModal';
import PurchasePayModal from './components/modals/PurchasePayModal';
import OpeningStockModal from './components/modals/OpeningStockModal';
import ToastContainer from './components/overlays/ToastContainer';
import ShidaBrandLogoInput from './components/overlays/ShidaBrandLogoInput';
import ShidaCustomerDetail from './components/overlays/ShidaCustomerDetail';
import ShidaLowStockModal from './components/modals/ShidaLowStockModal';
import { bootLegacyRuntime } from './legacy/loader';

export default function App() {
  useEffect(() => {
    bootLegacyRuntime();
  }, []);

  return (
    <>
      <LoginScreen />
      <MobileSidebarOverlay />
      <Sidebar />
      <AppMain />
      <SuspensionMsgModal />
      <CalculatorModal />
      <CashtypeModal />
      <RegisterModal />
      <DebtConfirmModal />
      <ReceiptModal />
      <ProductDetailModal />
      <ProductVariantPickerModal />
      <CategoryManagerModal />
      <AddProductModal />
      <ExpenseModal />
      <ChangePassModal />
      <PermissionModal />
      <PayDebtModal />
      <DebtHistoryModal />
      <ConfirmShiftModal />
      <ProductDeleteConfirmModal />
      <ReturnModal />
      <ShiftPrintModal />
      <PurchaseModal />
      <PurchasePayModal />
      <OpeningStockModal />
      <ToastContainer />
      <ShidaBrandLogoInput />
      <ShidaCustomerDetail />
      <ShidaLowStockModal />
    </>
  );
}
