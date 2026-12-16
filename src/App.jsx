import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import PublicFormPage from './pages/PublicFormPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLayout from './layouts/AdminLayout';
import DashboardOverviewPage from './pages/DashboardOverviewPage';
import ApplicationsPage from './pages/ApplicationsPage';
import AttendancePage from './pages/AttendancePage';
import FormBuilderPage from './pages/FormBuilderPage';
import ReportsPage from './pages/ReportsPage';
import ActivityLogsPage from './pages/ActivityLogsPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#120D1D] flex items-center justify-center text-purple-300 text-sm">
        Verifying session...
      </div>
    );
  }
  if (!session) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicFormPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardOverviewPage />} />
          <Route path="applications" element={<ApplicationsPage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="form-builder" element={<FormBuilderPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="logs" element={<ActivityLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
