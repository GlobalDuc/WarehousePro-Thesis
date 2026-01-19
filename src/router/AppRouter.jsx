import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import DashboardPage from '../pages/DashboardPage';
import ProductPage from '../pages/ProductPage';
import TransactionPage from '../pages/TransactionPage';
import LoginPage from '../pages/LoginPage';
import ProtectedRoute from './ProtectedRoute';
import AuditLogPage from '../pages/AuditLogPage';
import SettingPage from '../pages/SettingPage';
import PartnerPage from '../pages/PartnerPage';
import OrderPage from '../pages/OrderPage';
import ReportPage from '../pages/ReportPage';
import DebtPage from '../pages/DebtPage';
import WarehousePage from '../pages/WarehousePage';
import InventoryReportPage from '../pages/InventoryReportPage';
import QRScannerPage from '../pages/QRScannerPage';
import ScanLocationPage from '../pages/ScanLocationPage';
import ProductScanPage from '../components/product/ProductScanPage';
import EmailTemplateManager from '../components/common/EmailTemplateManager';

const AppRouter = () => {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductPage />} />
          <Route path="transactions" element={<TransactionPage />} />
          <Route path="partners" element={<PartnerPage />} />
          <Route path="orders" element={<OrderPage />} />
          <Route path="reports" element={<ReportPage />} />
          <Route path="debts" element={<DebtPage />} />
          <Route path="warehouses" element={<WarehousePage />} />
          <Route path="inventory-report" element={<InventoryReportPage />} />
          <Route path="/scan-camera" element={<QRScannerPage />} />
          <Route path="/warehouse/scan" element={<ScanLocationPage />} />
          <Route path="scan/product/:sku" element={<ProductScanPage />} />
          <Route path="/email-templates" element={<EmailTemplateManager />} />

          <Route
            path="audit-logs"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AuditLogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <SettingPage />
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
    </Router>
  );
};

export default AppRouter;