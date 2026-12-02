import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { PeriodManager } from '../modules/academic/PeriodManager';
import { apiClient } from '../core/api/client';

const toastMock = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
};

vi.mock('../core/ui/ToastContext', () => ({
  useToast: () => toastMock,
}));

vi.mock('../core/ui/ConfirmModal', () => ({
  useConfirm: () => vi.fn().mockResolvedValue(true),
}));

vi.mock('../core/api/client', () => ({
  apiClient: {
    callModule: vi.fn(),
    request: vi.fn(),
  },
}));

describe('PeriodManager - Edición completa de periodos lectivos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.callModule.mockImplementation((mod, endpoint, method) => {
      if (mod === 'mod-programas-estudio' && endpoint === 'periodos' && (!method || method === 'GET')) {
        return Promise.resolve([
          {
            id: 1,
            codigo: '2027-I',
            fecha_inicio: '2026-12-01T00:00:00',
            fecha_fin: '2027-08-31T00:00:00',
            fecha_fin_matricula_regular: '2027-08-31T00:00:00',
            fecha_fin_matricula_extemporanea: '2027-08-31T00:00:00',
            estado: 'matricula_abierta',
          },
        ]);
      }
      if (mod === 'mod-programas-estudio' && endpoint === 'periodos/1' && method === 'PUT') {
        return Promise.resolve({ id: 1, codigo: '2026-I' });
      }
      return Promise.resolve([]);
    });
  });

  it('permite editar código/nombre, fechas y estado al pulsar Editar periodo', async () => {
    const onUpdate = vi.fn();
    render(<PeriodManager onClose={vi.fn()} onUpdate={onUpdate} />);

    const editBtn = await screen.findByRole('button', { name: /Editar periodo/i });
    fireEvent.click(editBtn);

    const codigoInput = screen.getByPlaceholderText('Ej. 2026-I');
    expect(codigoInput).not.toBeDisabled();
    expect(codigoInput).toHaveValue('2027-I');

    fireEvent.change(codigoInput, { target: { value: '2026-i' } });

    const submitBtn = screen.getByRole('button', { name: /Guardar cambios/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.callModule).toHaveBeenCalledWith(
        'mod-programas-estudio',
        'periodos/1',
        'PUT',
        {
          codigo: '2026-I',
          fecha_inicio: '2026-12-01',
          fecha_fin: '2027-08-31',
          fecha_fin_matricula_regular: '2027-08-31',
          fecha_fin_matricula_extemporanea: '2027-08-31',
          estado: 'matricula_abierta',
        }
      );
    });
    expect(toastMock.success).toHaveBeenCalledWith('Periodo 2026-I actualizado');
    expect(onUpdate).toHaveBeenCalled();
  });
});
