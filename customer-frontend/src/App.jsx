import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Footer, Navbar, ProtectedRoute } from './components/Layout';
import {
  CategoriesPage, ContactPage, HomePage, PrivacyPage,
  SearchResultsPage, ServiceDetailsPage, ServicesPage, TermsPage
} from './pages/PublicPages';
import {
  ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage
} from './pages/AuthPages';
import {
  AddressSelectionPage, BookingConfirmationPage, BookingFormPage,
  BookingSummaryPage, PaymentFailurePage, PaymentSuccessPage, RazorpayPaymentPage
} from './pages/BookingFlowPages';
import {
  BookingDetailsPage, BookingTrackingPage, CancelRefundPage,
  CustomerDashboardPage, InvoicePage, MyAddressesPage, MyBookingsPage,
  MyProfilePage, MyReviewsPage, NotificationsPage, RescheduleBookingPage
} from './pages/CustomerPortalPages';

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
        <ToastProvider>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ flex: 1 }}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/services/:idOrSlug" element={<ServiceDetailsPage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />

                {/* Protected Booking & Payment Flow */}
                <Route path="/book/:serviceId" element={<ProtectedRoute><BookingFormPage /></ProtectedRoute>} />
                <Route path="/book/:serviceId/address" element={<ProtectedRoute><AddressSelectionPage /></ProtectedRoute>} />
                <Route path="/book/:serviceId/summary" element={<ProtectedRoute><BookingSummaryPage /></ProtectedRoute>} />
                <Route path="/payment/:bookingId" element={<ProtectedRoute><RazorpayPaymentPage /></ProtectedRoute>} />
                <Route path="/payment/success/:bookingId" element={<ProtectedRoute><PaymentSuccessPage /></ProtectedRoute>} />
                <Route path="/payment/failure/:bookingId" element={<ProtectedRoute><PaymentFailurePage /></ProtectedRoute>} />
                <Route path="/booking-confirmation/:bookingId" element={<ProtectedRoute><BookingConfirmationPage /></ProtectedRoute>} />

                {/* Protected Customer Portal */}
                <Route path="/dashboard" element={<ProtectedRoute><CustomerDashboardPage /></ProtectedRoute>} />
                <Route path="/bookings" element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
                <Route path="/bookings/:id" element={<ProtectedRoute><BookingDetailsPage /></ProtectedRoute>} />
                <Route path="/bookings/:id/track" element={<ProtectedRoute><BookingTrackingPage /></ProtectedRoute>} />
                <Route path="/bookings/:id/reschedule" element={<ProtectedRoute><RescheduleBookingPage /></ProtectedRoute>} />
                <Route path="/bookings/:id/cancel" element={<ProtectedRoute><CancelRefundPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><MyProfilePage /></ProtectedRoute>} />
                <Route path="/addresses" element={<ProtectedRoute><MyAddressesPage /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                <Route path="/reviews" element={<ProtectedRoute><MyReviewsPage /></ProtectedRoute>} />
                <Route path="/invoices/:bookingId" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <Footer />
          </div>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
