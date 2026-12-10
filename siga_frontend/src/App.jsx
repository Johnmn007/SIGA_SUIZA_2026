import { Suspense, lazy, useState, useCallback } from 'react';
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
import {
  NAV_ITEMS,
  canSeeNavItem,
  getDefaultRouteForUser,
  getLegacyRoutePath,
} from './app/navigation/navConfig';
import { SkeletonLoader, SplashScreen } from './shared/ui';
import logoSuiza from './assets/logo_suiza_n.png';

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

function RequireNav({ user, navId, children }) {
  const item = NAV_ITEMS.find((n) => n.id === navId);
  if (item && !canSeeNavItem(item, user)) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }
  return children;
}

export function AppRoutes() {
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();

  const handleLegacyNavigate = (viewId) => {
    navigate(getLegacyRoutePath(viewId));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center flex flex-col items-center">
          <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-20 h-20 object-contain animate-pulse mb-3" />
          <div className="w-9 h-9 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-primary font-bold tracking-widest text-xs">IESTP SUIZA · SIGA</p>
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
            <Route path="*" element={<Navigate to="/login" replace />} />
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
                      <Route path="/inicio" element={<RequireNav user={user} navId="dashboard"><HomeDashboard onNavigate={handleLegacyNavigate} /></RequireNav>} />
                      <Route path="/academico/*" element={<RequireNav user={user} navId="academic"><AcademicDashboard /></RequireNav>} />
                      <Route path="/estudiantes/*" element={<RequireNav user={user} navId="students"><StudentMaster /></RequireNav>} />
                      <Route path="/matricula/*" element={<RequireNav user={user} navId="enrollment"><EnrollmentDashboard /></RequireNav>} />
                      <Route path="/coordinacion/*" element={<RequireNav user={user} navId="coordinator_academic"><CoordinatorAcademic /></RequireNav>} />
                      <Route path="/validacion-incorporaciones/*" element={<RequireNav user={user} navId="validacion_incorporaciones"><ValidacionIncorporacionesPage /></RequireNav>} />
                      <Route path="/docente/*" element={<RequireNav user={user} navId="evaluation"><EvaluationDashboard /></RequireNav>} />
                      <Route path="/supervision-actas" element={<RequireNav user={user} navId="coordinator_eval"><CoordinatorSupervision /></RequireNav>} />
                      <Route path="/tramites/*" element={<RequireNav user={user} navId="tramites"><TramitesDashboard /></RequireNav>} />
                      <Route path="/finanzas/*" element={<RequireNav user={user} navId="finanzas"><FinancesDashboard /></RequireNav>} />
                      <Route path="/mi-portal/*" element={<RequireNav user={user} navId="report_card"><StudentPortal /></RequireNav>} />
                      <Route path="/admin/*" element={<RequireNav user={user} navId="admin"><AdminDashboard onNavigate={handleLegacyNavigate} /></RequireNav>} />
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
  const [booting, setBooting] = useState(true);
  const finishSplash = useCallback(() => setBooting(false), []);

  return (
    <>
      {booting && <SplashScreen onFinish={finishSplash} duration={2000} />}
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
    </>
  );
}

export default App;
