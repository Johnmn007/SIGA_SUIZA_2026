import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider, useTheme } from '../app/providers/ThemeProvider';
import {
  getDefaultRouteForUser,
  getVisibleNavItems,
} from '../app/navigation/navConfig';
import { EnrollmentFlowDiagram } from '../modules/enrollment/EnrollmentFlowDiagram';
import { StudentPortal } from '../features/student-portal/StudentPortal';
import { AppRoutes } from '../App';
import { ModuleHero } from '../shared/ui';

const mockUseAuth = vi.fn();
const mockRequest = vi.fn();

vi.mock('../core/auth/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../core/api/client', () => ({
  apiClient: {
    request: (...args) => mockRequest(...args),
  },
  wsClient: {
    connected: false,
    connect: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn(() => () => {}),
  },
}));

vi.mock('../modules/enrollment/EnrollmentDashboard', () => ({
  EnrollmentDashboard: () => <div data-testid="enrollment-page">Matrícula Staff</div>,
}));

vi.mock('../modules/evaluation/StudentReportCard', () => ({
  StudentReportCard: () => <div data-testid="student-report-card">Boletín Mock</div>,
}));

function ThemeProbe() {
  const { theme, resolvedTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-state">{`${theme}:${resolvedTheme}`}</span>
      <button type="button" onClick={toggleTheme}>
        Cambiar tema
      </button>
    </div>
  );
}

describe('Design System 2.0, Navegación y Flujo Interactivo', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    mockUseAuth.mockReset();
    mockRequest.mockReset();
  });

  it('ThemeProvider alterna Light/Dark, sincroniza .dark en html y guarda localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-state').textContent).toBe('light:light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('siga_theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /Cambiar tema/i }));

    expect(screen.getByTestId('theme-state').textContent).toBe('dark:dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('siga_theme')).toBe('dark');
  });

  it('navConfig enruta estudiante a /mi-portal y permite /estudiantes a secretaria_academica', () => {
    const estudiante = { id: 10, role: 'estudiante', roles: ['estudiante'] };
    const secretaria = { id: 20, role: 'secretaria_academica', roles: ['secretaria_academica'] };

    expect(getDefaultRouteForUser(estudiante)).toBe('/mi-portal');
    expect(getVisibleNavItems(estudiante).map((i) => i.path)).toEqual(['/mi-portal']);

    expect(getDefaultRouteForUser(secretaria)).toBe('/inicio');
    const secPaths = getVisibleNavItems(secretaria).map((i) => i.path);
    expect(secPaths).toContain('/estudiantes');
    expect(secPaths).toContain('/academico');
    expect(secPaths).toContain('/validacion-incorporaciones');
    expect(secPaths).toContain('/tramites');
  });

  it('EnrollmentFlowDiagram muestra conteos en vivo y navega al hacer clic en estaciones', () => {
    const onNavigateTab = vi.fn();
    const students = [
      { id: 1, condicion_periodo: 'cachimbo' },
      { id: 2, condicion_periodo: 'cachimbo' },
      { id: 3, condicion_periodo: 'historico' },
      { id: 4, condicion_periodo: 'matriculado' },
    ];

    render(
      <EnrollmentFlowDiagram
        onNavigateTab={onNavigateTab}
        students={students}
        periodoActual={{ codigo: '2026-I' }}
      />
    );

    expect(screen.getByText('Habilitados (2026-I)')).toBeInTheDocument();
    expect(screen.getByText('Ingresantes (Cachimbos)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Abrir Admisión Ciclo I/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('admision');

    fireEvent.click(screen.getByRole('button', { name: /Probar reglas de restricciones/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('restricciones');
  });

  it('StudentPortal renderiza portal estudiantil móvil y abre el SideDrawer QR', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 7, full_name: 'Lucía Ríos', email: 'lucia@suiza.edu.pe', roles: ['estudiante'] },
      openPasswordModal: vi.fn(),
    });

    mockRequest.mockImplementation((url) => {
      if (url.includes('/estudiantes/mi-ficha')) {
        return Promise.resolve({
          id: 99,
          nombres: 'Lucía',
          apellidos: 'Ríos Paredes',
          codigo_estudiante: '2026-0099',
          dni: '71234567',
          ciclo_actual: 2,
          pago_matricula: true,
        });
      }
      if (url.includes('/avance')) {
        return Promise.resolve({ creditos_aprobados: 42, creditos_totales: 120 });
      }
      if (url.includes('/estado-cuenta')) {
        return Promise.resolve({
          pagos: [
            {
              id: 501,
              codigo_recibo: 'REC-2026-501',
              concepto_nombre: 'Matrícula Ordinaria 2026-I',
              monto: 180,
              fecha: '2026-03-10',
            },
          ],
        });
      }
      return Promise.resolve({});
    });

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/mi-portal?tab=pagos']}>
            <Routes>
              <Route path="/mi-portal" element={<StudentPortal />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('REC-2026-501')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Ver QR/i }));

    await waitFor(() => {
      const dialog = screen.getByRole('dialog', { name: /Comprobante Verificable QR/i });
      expect(dialog).toBeInTheDocument();
      expect(within(dialog).getByText('Matrícula Ordinaria 2026-I')).toBeInTheDocument();
    });
  });

  it('index.css vincula dark: solo a .dark y define tokens semanticos --color-line y --color-primary-hover', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../index.css'), 'utf8');
    expect(css).toMatch(/@custom-variant\s+dark\s+\(&:where\(\.dark,\s*\.dark \*\)\);/);
    expect(css).toContain('--color-line: var(--border-subtle);');
    expect(css).toContain('--color-primary-hover: var(--brand-primary-hover);');
  });

  it('AppRoutes redirige a /mi-portal si un estudiante entra a /matricula tras cerrar sesión previa', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { id: 9, full_name: 'Mateo', email: '76543210@siga.edu', roles: ['estudiante'] },
      permissions: [],
      logout: vi.fn(),
      openPasswordModal: vi.fn(),
    });
    mockRequest.mockResolvedValue(null);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/matricula']}>
            <AppRoutes />
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Portal Estudiantil 360°/i)).toBeInTheDocument();
    });
    expect(screen.queryByTestId('enrollment-page')).not.toBeInTheDocument();
  });

  it('ModuleHero normaliza encabezados con logo, kene-texture y capas tech-bg en todas las secciones', () => {
    const { container } = render(
      <ModuleHero eyebrow="Sección Test" title="Título Normalizado" subtitle="Subtítulo" />
    );

    const header = container.querySelector('header');
    expect(header.className).toContain('kene-texture');
    expect(screen.getByAltText('Logo IESTP Suiza')).toBeInTheDocument();
    expect(header.innerHTML).toContain('background-image');

    const moduleFiles = [
      '../modules/academic/CoordinatorAcademic.jsx',
      '../modules/evaluation/EvaluationDashboard.jsx',
      '../modules/evaluation/CoordinatorSupervision.jsx',
      '../modules/academic/TramitesDashboard.jsx',
      '../modules/admin/AdminDashboard.jsx',
      '../modules/academic/AcademicDashboard.jsx',
      '../modules/finances/FinancesDashboard.jsx',
    ];
    for (const rel of moduleFiles) {
      const src = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
      expect(src).toContain('<ModuleHero');
    }
  });
});
