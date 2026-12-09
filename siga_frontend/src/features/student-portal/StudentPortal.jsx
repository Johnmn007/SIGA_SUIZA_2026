import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  BookOpen,
  CreditCard,
  GraduationCap,
  Home,
  KeyRound,
  Mail,
  Moon,
  Phone,
  QrCode,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../../core/auth/useAuth';
import { apiClient } from '../../core/api/client';
import { extractUserRoles } from '../../app/navigation/navConfig';
import { useTheme } from '../../app/providers/ThemeProvider';
import { StudentReportCard } from '../../modules/evaluation/StudentReportCard';
import { KpiCard, ModuleHero, SectionTabs, SideDrawer, SkeletonLoader, StatusPill } from '../../shared/ui';

const PORTAL_TABS = [
  { id: 'resumen', label: 'Resumen', Icon: Home },
  { id: 'boletin', label: 'Boletín de Notas', Icon: BookOpen },
  { id: 'pagos', label: 'Pagos y QR', Icon: CreditCard },
  { id: 'ficha', label: 'Mi Ficha', Icon: User },
];

export function StudentPortal() {
  const { user, openPasswordModal } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [qrReceipt, setQrReceipt] = useState(null);

  const roles = extractUserRoles(user);
  const isEstudiante = roles.includes('estudiante') && !user?.is_superuser && roles.length === 1;
  const activeTab = searchParams.get('tab') || 'resumen';

  const setTab = (tabId) => navigate(`/mi-portal?tab=${tabId}`);

  const { data: miFicha, isLoading: loadingFicha } = useQuery({
    queryKey: ['estudiante', 'mi-ficha', user?.id],
    queryFn: () => apiClient.request('/api/mod-gestion-academica/estudiantes/mi-ficha').catch(() => null),
    enabled: isEstudiante,
  });

  const { data: avance } = useQuery({
    queryKey: ['estudiante', miFicha?.id, 'avance'],
    queryFn: () => apiClient.request(`/api/mod-gestion-academica/estudiantes/${miFicha.id}/avance`).catch(() => null),
    enabled: isEstudiante && Boolean(miFicha?.id),
  });

  const { data: estadoCuenta, isLoading: loadingPagos } = useQuery({
    queryKey: ['tesoreria', 'estado-cuenta', miFicha?.id],
    queryFn: () =>
      apiClient.request(`/api/mod-gestion-academica/tesoreria/estudiantes/${miFicha.id}/estado-cuenta`).catch(() => null),
    enabled: isEstudiante && Boolean(miFicha?.id),
  });

  // Personal administrativo / docente / admin ve directamente el buscador de boletines completos
  if (!isEstudiante) {
    return <StudentReportCard />;
  }

  const creditosAprobados = avance?.creditos_aprobados ?? 0;
  const creditosTotales = avance?.creditos_totales ?? avance?.creditos_plan ?? 0;
  const porcentajeAvance =
    creditosTotales > 0 ? Math.min(100, Math.round((creditosAprobados / creditosTotales) * 100)) : 0;
  const pagos = estadoCuenta?.pagos || estadoCuenta?.recibos || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <ModuleHero
        eyebrow="Portal Estudiantil 360°"
        title={miFicha ? `${miFicha.nombres}` : user?.full_name || 'Estudiante'}
        accent={miFicha?.apellidos || ''}
        subtitle={
          miFicha
            ? `Código ${miFicha.codigo_estudiante || '—'} · DNI ${miFicha.dni || '—'} · Ciclo ${miFicha.ciclo_actual || 1}`
            : 'Consulta tu avance académico, notas oficiales y comprobantes QR.'
        }
        icon={GraduationCap}
        showLogo
        actions={
          <StatusPill tone={miFicha?.pago_matricula ? 'success' : 'warning'} dot>
            {miFicha?.pago_matricula ? 'Matrícula al día' : 'Pago por verificar'}
          </StatusPill>
        }
      />

      <div className="hidden lg:block">
        <SectionTabs
          tabs={PORTAL_TABS}
          activeId={activeTab}
          onChange={setTab}
          ariaLabel="Secciones del portal estudiantil"
        />
      </div>

      {activeTab === 'resumen' && (
        loadingFicha ? (
          <SkeletonLoader variant="cards" rows={3} />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <KpiCard
                label="Avance Curricular"
                value={`${porcentajeAvance}%`}
                hint={`${creditosAprobados} de ${creditosTotales || '—'} créditos (meta MINEDU >= 70%)`}
                icon={Award}
                tone={porcentajeAvance >= 70 ? 'success' : 'primary'}
                actionLabel="Ver mi boletín"
                onClick={() => setTab('boletin')}
              />
              <KpiCard
                label="Ciclo Actual"
                value={`Ciclo ${miFicha?.ciclo_actual || 1}`}
                hint={`Estado: ${miFicha?.estado_academico || 'Regular'}`}
                icon={BookOpen}
                tone="info"
              />
              <KpiCard
                label="Comprobantes Registrados"
                value={Array.isArray(pagos) ? pagos.length : 0}
                hint="Recibos verificables con código QR"
                icon={CreditCard}
                tone="success"
                actionLabel="Ver mis pagos QR"
                onClick={() => setTab('pagos')}
              />
            </div>

            <div className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600 dark:text-slate-300">Progreso hacia promoción / egreso (regla MINEDU 70%)</span>
                <span className="tabular-data text-primary">{porcentajeAvance}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0044B2] to-[#059669] transition-all duration-500"
                  style={{ width: `${porcentajeAvance}%` }}
                />
              </div>
            </div>
          </div>
        )
      )}

      {activeTab === 'boletin' && <StudentReportCard />}

      {activeTab === 'pagos' && (
        <div className="space-y-4">
          {loadingPagos ? (
            <SkeletonLoader variant="table" rows={4} />
          ) : !Array.isArray(pagos) || pagos.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <QrCode size={32} className="mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-bold">Aún no registras comprobantes en Tesorería</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Cuando realices un pago en Caja aparecerá aquí con su código QR verificable.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {pagos.map((p, idx) => (
                <div
                  key={p.id || p.codigo || idx}
                  className="glass-card p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-primary truncate">
                      {p.codigo_recibo || p.codigo || `REC-${p.id || idx + 1}`}
                    </p>
                    <p className="text-sm font-bold truncate mt-0.5">
                      {p.concepto_nombre || p.concepto || 'Pago Institucional'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-data">
                      S/ {Number(p.monto || 0).toFixed(2)} · {String(p.fecha || p.created_at || '').slice(0, 10)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrReceipt(p)}
                    className="px-3 py-2 rounded-xl bg-primary-soft text-primary text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <QrCode size={15} />
                    Ver QR
                  </button>
                </div>
              ))}
            </div>
          )}

          <SideDrawer
            isOpen={Boolean(qrReceipt)}
            onClose={() => setQrReceipt(null)}
            title="Comprobante Verificable QR"
            subtitle={qrReceipt?.concepto_nombre || qrReceipt?.concepto || ''}
            size="sm"
          >
            {qrReceipt && (
              <div className="flex flex-col items-center text-center space-y-4 py-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <QRCodeSVG
                    value={
                      qrReceipt.qr_url ||
                      `${window.location.origin}/?recibo=${encodeURIComponent(qrReceipt.codigo_recibo || qrReceipt.codigo || qrReceipt.id)}`
                    }
                    size={196}
                  />
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-primary">
                    {qrReceipt.codigo_recibo || qrReceipt.codigo || `REC-${qrReceipt.id}`}
                  </p>
                  <p className="text-2xl font-extrabold tabular-data mt-1">
                    S/ {Number(qrReceipt.monto || 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Muestra este código QR en ventanilla o secretaría para validación inmediata.
                  </p>
                </div>
              </div>
            )}
          </SideDrawer>
        </div>
      )}

      {activeTab === 'ficha' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Identidad y Contacto
            </h3>
            <div className="space-y-2.5 text-sm">
              <p className="flex items-center gap-2.5">
                <User size={16} className="text-primary shrink-0" />
                <span className="font-semibold">{miFicha ? `${miFicha.nombres} ${miFicha.apellidos}` : user?.full_name}</span>
              </p>
              <p className="flex items-center gap-2.5 font-mono text-xs">
                <GraduationCap size={16} className="text-primary shrink-0" />
                <span>Código: {miFicha?.codigo_estudiante || '—'} · DNI: {miFicha?.dni || '—'}</span>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Mail size={16} className="text-primary shrink-0" />
                <span>{miFicha?.email_institucional || miFicha?.email_personal || user?.email}</span>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Phone size={16} className="text-primary shrink-0" />
                <span>{miFicha?.celular || 'Sin teléfono registrado'}</span>
              </p>
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Preferencias y Seguridad
            </h3>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-line bg-slate-light text-xs font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {resolvedTheme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-primary" />}
                  Tema visual actual: {resolvedTheme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}
                </span>
                <span className="text-primary">Cambiar</span>
              </button>
              <button
                type="button"
                onClick={openPasswordModal}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-line bg-slate-light text-xs font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <KeyRound size={16} className="text-primary" />
                  Cambiar mi contraseña
                </span>
                <span className="text-primary">Abrir →</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
