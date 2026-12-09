import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './core/auth/AuthProvider';
import { useAuth } from './core/auth/useAuth';
import { LoginForm } from './core/auth/LoginForm';
import { ToastProvider } from './core/ui/ToastContext';
import { ConfirmProvider } from './core/ui/ConfirmModal';
import { ThemeProvider } from './app/providers/ThemeProvider';
import { queryClient } from './app/providers/QueryClient';
import { AppShell } from './app/layouts/AppShell';
import { getDefaultRouteForUser, getLegacyRoutePath } from './app/navigation/navConfig';
import { SkeletonLoader } from './shared/ui';

const HomeDashboard = lazy(() =>
  import('./features/home/HomeDashboard').then((m) => ({ default: m.HomeDashboard }))
);
const AcademicDashboard = lazy(() =>
  import('./modules/academic/AcademicDashboard').then((m) => ({ default: m.AcademicDashboard }))
);
const StudentMaster = lazy(() =>
  import('./modules/students/StudentMaster').then((m) => ({ default: m.StudentMaster }))
);
const EnrollmentDashboard = lazy(() =>
  import('./modules/enrollment/EnrollmentDashboard').then((m) => ({ default: m.EnrollmentDashboard }))
);
const CoordinatorAcademic = lazy(() =>
  import('./modules/academic/CoordinatorAcademic').then((m) => ({ default: m.CoordinatorAcademic }))
);
const ValidacionIncorporacionesPage = lazy(() =>
  import('./modules/academic/ValidacionIncorporacionesPage').then((m) => ({ default: m.ValidacionIncorporacionesPage }))
);
const EvaluationDashboard = lazy(() =>
  import('./modules/evaluation/EvaluationDashboard').then((m) => ({ default: m.EvaluationDashboard }))
);
const CoordinatorSupervision = lazy(() =>
  import('./modules/evaluation/CoordinatorSupervision').then((m) => ({ default: m.CoordinatorSupervision }))
);
const StudentPortal = lazy(() =>
  import('./features/student-portal/StudentPortal').then((m) => ({ default: m.StudentPortal }))
);
const TramitesDashboard = lazy(() =>
  import('./modules/academic/TramitesDashboard').then((m) => ({ default: m.TramitesDashboard }))
);
const FinancesDashboard = lazy(() =>
  import('./modules/finances/FinancesDashboard').then((m) => ({ default: m.FinancesDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./modules/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const PublicVerification = lazy(() => import('./modules/finances/PublicVerification'));

function AppRoutes() {
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();

  const handleLegacyNavigate = (viewId) => {
    navigate(getLegacyRoutePath(viewId));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-primary font-bold tracking-widest text-sm">IESTP SUIZA · SIGA</p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="p-6"><SkeletonLoader variant="cards" rows={3} /></div>}>
      <Routes>
        <Route path="/verificar/*" element={<PublicVerification />} />

        {!isAuthenticated ? (
          <>
            <Route path="/login" element={<LoginForm />} />
            <Route path="*" element={<LoginForm />} />
          </>
        ) : (
          <>
            <Route path="/login" element={<Navigate to={getDefaultRouteForUser(user)} replace />} />
            <Route path="/" element={<Navigate to={getDefaultRouteForUser(user)} replace />} />
            <Route
              path="/*"
              element={
                <AppShell onNavigate={handleLegacyNavigate}>
                  <Suspense fallback={<SkeletonLoader variant="cards" rows={3} />}>
                    <Routes>
                      <Route path="/inicio" element={<HomeDashboard onNavigate={handleLegacyNavigate} />} />
                      <Route path="/academico/*" element={<AcademicDashboard />} />
                      <Route path="/estudiantes/*" element={<StudentMaster />} />
                      <Route path="/matricula/*" element={<EnrollmentDashboard />} />
                      <Route path="/coordinacion/*" element={<CoordinatorAcademic />} />
                      <Route path="/validacion-incorporaciones/*" element={<ValidacionIncorporacionesPage />} />
                      <Route path="/docente/*" element={<EvaluationDashboard />} />
                      <Route path="/supervision-actas" element={<CoordinatorSupervision />} />
                      <Route path="/tramites/*" element={<TramitesDashboard />} />
                      <Route path="/finanzas/*" element={<FinancesDashboard />} />
                      <Route path="/mi-portal/*" element={<StudentPortal />} />
                      <Route path="/admin/*" element={<AdminDashboard onNavigate={handleLegacyNavigate} />} />
                      <Route path="*" element={<Navigate to={getDefaultRouteForUser(user)} replace />} />
                    </Routes>
                  </Suspense>
                </AppShell>
              }
            />
          </>
        )}
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
