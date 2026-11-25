import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
import { LandingPage } from '../pages/auth/LandingPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { ProfilePage } from '../pages/auth/ProfilePage';
import {
  NotFoundPage,
  UnauthorizedPage,
  ServerErrorPage,
} from '../pages/auth/ErrorPages';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { PatientsListPage } from '../pages/patients/PatientsListPage';
import { PatientDetailPage } from '../pages/patients/PatientDetailPage';
import { StudiesListPage } from '../pages/studies/StudiesListPage';
import { StudyDetailPage } from '../pages/studies/StudyDetailPage';
import { NewAnalysisPage } from '../pages/analysis/NewAnalysisPage';
import { AnalysisResultsPage } from '../pages/analysis/AnalysisResultsPage';
import { AnalysisHistoryPage } from '../pages/analysis/AnalysisHistoryPage';
import { ReportsListPage } from '../pages/reports/ReportsListPage';
import { ReportDetailPage } from '../pages/reports/ReportDetailPage';
import { SettingsPage } from '../pages/settings/SettingsPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Public Landing & Auth Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/server-error" element={<ServerErrorPage />} />

      {/* Protected Application Shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/patients" element={<PatientsListPage />} />
        <Route path="/patients/:id" element={<PatientDetailPage />} />
        <Route path="/studies" element={<StudiesListPage />} />
        <Route path="/studies/:id" element={<StudyDetailPage />} />
        <Route path="/analysis/new" element={<NewAnalysisPage />} />
        <Route path="/analysis/history" element={<AnalysisHistoryPage />} />
        <Route path="/analysis/:id" element={<AnalysisResultsPage />} />
        <Route path="/reports" element={<ReportsListPage />} />
        <Route path="/reports/:id" element={<ReportDetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
