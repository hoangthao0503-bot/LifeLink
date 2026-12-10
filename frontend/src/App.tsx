import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { getHomeRouteForRole, LoginPage } from './pages/LoginPage';
import { DonorDashboardPage } from './pages/DonorDashboardPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { MedicalWorkbenchPage } from './pages/MedicalWorkbenchPage';
import { InventoryPage } from './pages/InventoryPage';
import { HospitalPortalPage } from './pages/HospitalPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { DonorsDirectoryPage } from './pages/DonorsDirectoryPage';
import { PortalHomePage } from './pages/PortalHomePage';
import { UserRole } from './types';

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Đang khởi tạo phiên làm việc...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PortalHomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/donor"
            element={
              <ProtectedRoute roles={['DONOR']}>
                <DonorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/campaigns"
            element={
              <ProtectedRoute
                roles={['DONOR', 'MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN']}
              >
                <CampaignsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/medical"
            element={
              <ProtectedRoute roles={['MEDICAL_STAFF', 'ADMIN']}>
                <MedicalWorkbenchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedRoute roles={['INVENTORY_STAFF', 'MEDICAL_STAFF', 'ADMIN']}>
                <InventoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hospital"
            element={
              <ProtectedRoute roles={['HOSPITAL', 'ADMIN']}>
                <HospitalPortalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donors"
            element={
              <ProtectedRoute roles={['MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN']}>
                <DonorsDirectoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
