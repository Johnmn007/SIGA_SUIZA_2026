import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { SpecialIncorporationModal } from '../modules/students/SpecialIncorporationModal';
import { IncorporacionesPanel } from '../modules/academic/IncorporacionesPanel';

const mockUseAuth = vi.fn();
const mockRequest = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

vi.mock('../core/auth/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../core/api/client', () => ({
  apiClient: {
    request: (...args) => mockRequest(...args),
  },
}));

vi.mock('../core/ui/ToastContext', () => ({
  useToast: () => mockToast,
}));

describe('Incorporación Especial y Bandeja de Fiscalización', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockRequest.mockReset();
    mockToast.success.mockReset();
    mockToast.error.mockReset();
    mockToast.warning.mockReset();
  });

  it('SpecialIncorporationModal recorre fases, carga malla y envía expediente atómico', async () => {
    mockRequest.mockImplementation((url, opts) => {
      if (url.includes('/planes/')) return Promise.resolve([{ id: 1, codigo: 'P-2026', nombre: 'Plan V' }]);
      if (url.includes('/periodos')) return Promise.resolve([{ id: 2, codigo: '2026-II', estado: 'matricula_abierta' }]);
      if (url.includes('/malla')) {
        return Promise.resolve([
          {
            id: 10,
            periodo: 1,
            nombre: 'Módulo I',
            unidades: [{ id: 101, nombre: 'Algoritmos', creditos: 4 }],
          },
        ]);
      }
      if (url.includes('/incorporacion-especial') && opts?.method === 'POST') {
        return Promise.resolve({ id: 77, estado: 'en_revision_coordinacion' });
      }
      return Promise.resolve([]);
    });

    const onSuccess = vi.fn();

    render(
      <SpecialIncorporationModal
        isOpen={true}
        onClose={vi.fn()}
        onSuccess={onSuccess}
        programas={[{ id: 1, nombre: 'Sistemas' }]}
      />
    );

    // Fase 1 -> Fase 2
    fireEvent.click(screen.getByRole('button', { name: /Siguiente Fase/i }));

    // Completar DNI, nombres y apellidos en Fase 2
    fireEvent.change(screen.getByPlaceholderText(/8 dígitos/i), { target: { value: '76543210' } });
    const textboxes = screen.getAllByRole('textbox');
    // dni (0), nombres (1), apellidos (2)
    fireEvent.change(textboxes[1], { target: { value: 'Carlos' } });
    fireEvent.change(textboxes[2], { target: { value: 'Mendoza' } });

    fireEvent.click(screen.getByRole('button', { name: /Siguiente Fase/i }));
    // Fase 3 -> Fase 4
    fireEvent.click(screen.getByRole('button', { name: /Siguiente Fase/i }));

    await waitFor(() => {
      expect(screen.getByText('Algoritmos')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Marcar ciclo aprobado/i }));
    fireEvent.click(screen.getByRole('button', { name: /Siguiente Fase/i }));

    // Fase 5 -> Enviar a Fiscalización
    fireEvent.click(screen.getByRole('button', { name: /Enviar a Fiscalización/i }));

    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        '/api/mod-gestion-academica/estudiantes/incorporacion-especial',
        expect.objectContaining({ method: 'POST' })
      );
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it('IncorporacionesPanel permite al Coordinador inspeccionar y aprobar etapa', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 2, full_name: 'Coord Prog 1', roles: ['coordinador_programa'] },
    });

    mockRequest.mockImplementation((url, opts) => {
      if (url.startsWith('/api/mod-gestion-academica/incorporaciones/') && (!opts || !opts.method)) {
        return Promise.resolve([
          {
            id: 55,
            tipo_etiqueta: 'Traslado Externo',
            estado: 'en_revision_coordinacion',
            ciclo_destino: 3,
            numero_resolucion: 'RD-099-2026',
            registrado_por_nombre: 'Ana Sec',
            detalles: [{ id: 1, unidad_didactica_id: 101, ciclo: 1, estado_curso: 'convalidado', nota: 16 }],
            trazabilidad: [{ accion: 'registrado', usuario_nombre: 'Ana Sec', rol: 'secretaria_programa', comentario: 'Inicio', fecha: '2026-08-01T10:00:00Z' }],
            estudiante: { id: 9, nombres: 'Mateo', apellidos: 'Salazar', dni: '76543210', codigo_estudiante: '2024-900123' },
          },
        ]);
      }
      if (url.includes('/revisar') && opts?.method === 'POST') {
        return Promise.resolve({
          id: 55,
          tipo_etiqueta: 'Traslado Externo',
          estado: 'en_revision_secretaria',
          ciclo_destino: 3,
          detalles: [],
          trazabilidad: [],
          estudiante: { id: 9, nombres: 'Mateo', apellidos: 'Salazar', dni: '76543210', codigo_estudiante: '2024-900123' },
        });
      }
      return Promise.resolve([]);
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <IncorporacionesPanel scope="coordinador" />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Salazar, Mateo/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Inspeccionar/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Aprobar Etapa/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Aprobar Etapa/i }));

    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        '/api/mod-gestion-academica/incorporaciones/55/revisar',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('IncorporacionesPanel abre directamente en etapa Secretaría Académica cuando ingresa ese rol', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 40, full_name: 'Sec Acad', roles: ['secretaria_academica'] },
    });

    mockRequest.mockResolvedValue([
      {
        id: 56,
        tipo_etiqueta: 'Regularización Histórica',
        estado: 'en_revision_secretaria',
        ciclo_destino: 2,
        detalles: [],
        trazabilidad: [],
        estudiante: { id: 10, nombres: 'Elena', apellidos: 'Ríos', dni: '70112233', codigo_estudiante: '2025-11' },
      },
      {
        id: 57,
        tipo_etiqueta: 'Traslado Interno',
        estado: 'en_revision_coordinacion',
        ciclo_destino: 2,
        detalles: [],
        trazabilidad: [],
        estudiante: { id: 11, nombres: 'Luis', apellidos: 'Paz', dni: '70112244', codigo_estudiante: '2025-12' },
      },
    ]);

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <IncorporacionesPanel scope="fiscalizacion" />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Ríos, Elena/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Paz, Luis/i)).not.toBeInTheDocument();
  });
});
