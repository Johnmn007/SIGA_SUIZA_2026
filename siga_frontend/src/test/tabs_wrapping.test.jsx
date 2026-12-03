import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { AdminDashboard } from '../modules/admin/AdminDashboard';
import { apiClient } from '../core/api/client';

vi.mock('../core/auth/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, email: 'admin@siga.edu', is_superuser: true, roles: ['superadmin'] },
    permissions: ['core:user:manage'],
  }),
}));

vi.mock('../core/api/client', () => ({
  apiClient: {
    getSystemStatus: vi.fn(),
    getModules: vi.fn(),
    request: vi.fn(),
  },
}));

vi.mock('../modules/admin/UserManagement', () => ({ UserManagement: () => <div /> }));
vi.mock('../modules/admin/AuditLogs', () => ({ AuditLogs: () => <div /> }));
vi.mock('../modules/admin/StaffManagement', () => ({ StaffManagement: () => <div /> }));
vi.mock('../modules/admin/AdmissionModule', () => ({ AdmissionModule: () => <div /> }));

describe('Menús horizontales sin barra de scroll', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.getSystemStatus.mockResolvedValue({
      status: 'active',
      environment: 'production',
      core_version: '1.0.0',
      modules: { total: 7, healthy: 7 },
    });
    apiClient.getModules.mockResolvedValue({ modules: [] });
  });

  it('AdminDashboard acomoda sus pestañas con flex-wrap y sin overflow-x-auto', async () => {
    render(<AdminDashboard onNavigate={vi.fn()} />);

    const tabResumen = await screen.findByRole('button', { name: /Resumen/i });
    const tabContainer = tabResumen.parentElement;
    const outerWrapper = tabContainer.parentElement;

    expect(tabContainer.className).toContain('flex-wrap');
    expect(tabContainer.className).not.toContain('min-w-max');
    expect(outerWrapper.className).not.toContain('overflow-x-auto');
  });

  it('CoordinatorAcademic acomoda sus pestañas con flex-wrap y sin overflow-x-auto', () => {
    const coordPath = path.resolve(process.cwd(), 'src/modules/academic/CoordinatorAcademic.jsx');
    const source = fs.readFileSync(coordPath, 'utf8');
    expect(source).toContain('flex flex-wrap gap-2 border-b border-slate-200 mb-6 pb-1');
    expect(source).not.toContain('border-b border-slate-200 mb-6 overflow-x-auto');
  });

  it('enrollmentPremium.css envuelve .sma-tabs sin overflow-x: auto ni scrollbar', () => {
    const cssPath = path.resolve(process.cwd(), 'src/modules/enrollment/enrollmentPremium.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const match = css.match(/\.sma-tabs\s*\{[^}]*\}/);
    expect(match).not.toBeNull();
    expect(match[0]).toContain('flex-wrap: wrap');
    expect(match[0]).not.toContain('overflow-x: auto');
    expect(css).not.toContain('.sma-tabs::-webkit-scrollbar');
  });
});
