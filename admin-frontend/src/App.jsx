import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedAdminRoute } from './components/AdminLayout';
import {
  AdminCustomerDetailsPage, AdminDashboardPage, AdminLoginPage, AdminReportsPage, AdminUsersPage
} from './pages/AdminCorePages';
import {
  AdminBookingDetailsPage, AdminBookingsPage, AdminInvoicesPage,
  AdminPaymentsPage, AdminProviderAssignmentPage, AdminRefundsPage
} from './pages/AdminOperationsPages';
import {
  AdminAuditLogsPage, AdminCategoriesPage, AdminCouponsPage, AdminNotificationsPage,
  AdminProviderDetailsPage, AdminProvidersPage, AdminReviewsPage, AdminServicesPage, AdminSettingsPage
} from './pages/AdminCatalogPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route path="/" element={<ProtectedAdminRoute><AdminDashboardPage /></ProtectedAdminRoute>} />
          <Route path="/users" element={<ProtectedAdminRoute><AdminUsersPage /></ProtectedAdminRoute>} />
          <Route path="/users/:id" element={<ProtectedAdminRoute><AdminCustomerDetailsPage /></ProtectedAdminRoute>} />
          <Route path="/services" element={<ProtectedAdminRoute><AdminServicesPage /></ProtectedAdminRoute>} />
          <Route path="/categories" element={<ProtectedAdminRoute><AdminCategoriesPage /></ProtectedAdminRoute>} />
          <Route path="/providers" element={<ProtectedAdminRoute><AdminProvidersPage /></ProtectedAdminRoute>} />
          <Route path="/providers/:id" element={<ProtectedAdminRoute><AdminProviderDetailsPage /></ProtectedAdminRoute>} />
          <Route path="/bookings" element={<ProtectedAdminRoute><AdminBookingsPage /></ProtectedAdminRoute>} />
          <Route path="/bookings/:id" element={<ProtectedAdminRoute><AdminBookingDetailsPage /></ProtectedAdminRoute>} />
          <Route path="/bookings/:id/assign" element={<ProtectedAdminRoute><AdminProviderAssignmentPage /></ProtectedAdminRoute>} />
          <Route path="/payments" element={<ProtectedAdminRoute><AdminPaymentsPage /></ProtectedAdminRoute>} />
          <Route path="/refunds" element={<ProtectedAdminRoute><AdminRefundsPage /></ProtectedAdminRoute>} />
          <Route path="/invoices" element={<ProtectedAdminRoute><AdminInvoicesPage /></ProtectedAdminRoute>} />
          <Route path="/reviews" element={<ProtectedAdminRoute><AdminReviewsPage /></ProtectedAdminRoute>} />
          <Route path="/coupons" element={<ProtectedAdminRoute><AdminCouponsPage /></ProtectedAdminRoute>} />
          <Route path="/reports" element={<ProtectedAdminRoute><AdminReportsPage /></ProtectedAdminRoute>} />
          <Route path="/notifications" element={<ProtectedAdminRoute><AdminNotificationsPage /></ProtectedAdminRoute>} />
          <Route path="/audit-logs" element={<ProtectedAdminRoute><AdminAuditLogsPage /></ProtectedAdminRoute>} />
          <Route path="/settings" element={<ProtectedAdminRoute><AdminSettingsPage /></ProtectedAdminRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
