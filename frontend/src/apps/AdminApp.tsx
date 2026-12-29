import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AdminHostGuard } from '../components/common/AdminHostGuard';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminNoticesPage } from '../pages/admin/AdminNoticesPage';
import { AdminNoticeEditorPage } from '../pages/admin/AdminNoticeEditorPage';
import { AdminMediaPage } from '../pages/admin/AdminMediaPage';
import { AdminAdmissionEnquiriesPage } from '../pages/admin/AdminAdmissionEnquiriesPage';

export const AdminApp: React.FC = () => {
  return (
    <AdminHostGuard>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/login" element={<Navigate to="/admin/login" replace />} />
            <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/notices" element={<AdminNoticesPage />} />
                <Route path="/admin/notices/create" element={<AdminNoticeEditorPage />} />
                <Route path="/admin/notices/edit/:id" element={<AdminNoticeEditorPage />} />
                <Route path="/admin/media" element={<AdminMediaPage />} />
                <Route path="/admin/enquiries" element={<AdminAdmissionEnquiriesPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AdminHostGuard>
  );
};

export default AdminApp;
