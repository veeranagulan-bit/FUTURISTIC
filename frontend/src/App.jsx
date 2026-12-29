import React from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import InstallAppBanner from './components/InstallAppBanner';
import IncomingCallAlert from './components/IncomingCallAlert';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import HowItWorksPage from './pages/HowItWorksPage';
import FindBloodPage from './pages/FindBloodPage';
import NearbyBloodBanksPage from './pages/NearbyBloodBanksPage';
import DonationCampsPage from './pages/DonationCampsPage';
import BecomeDonorPage from './pages/BecomeDonorPage';
import EmergencyRequestPage from './pages/EmergencyRequestPage';
import ContactPage from './pages/ContactPage';
import FaqPage from './pages/FaqPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import DonorDashboard from './pages/DonorDashboard';
import RequesterDashboard from './pages/RequesterDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import AdminDashboard from './pages/AdminDashboard';

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <InstallAppBanner />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <IncomingCallAlert />
          <Routes>
            {/* Public Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/find-blood" element={<FindBloodPage />} />
              <Route path="/nearby-blood-banks" element={<NearbyBloodBanksPage />} />
              <Route path="/donation-camps" element={<DonationCampsPage />} />
              <Route path="/become-donor" element={<BecomeDonorPage />} />
              <Route path="/emergency-request" element={<EmergencyRequestPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Role-Based Protected Dashboards */}
            <Route
              path="/dashboard/donor"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DonorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/requester"
              element={
                <ProtectedRoute allowedRoles={['requester']}>
                  <RequesterDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/hospital"
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <HospitalDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
