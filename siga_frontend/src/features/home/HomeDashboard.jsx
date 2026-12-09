import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Boxes,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileCheck,
  GraduationCap,
  LineChart,
  Rocket,
  Server,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react';
import { useAuth } from '../../core/auth/useAuth';
import { apiClient } from '../../core/api/client';
import { extractUserRoles } from '../../app/navigation/navConfig';
import { KpiCard, ModuleHero, SkeletonLoader, StatusPill } from '../../shared/ui';

function safeRequest(path, fallback = []) {
  return apiClient.request(path).catch(() => fallback);
}

export function HomeDashboard({ onNavigate }) {
  const { user, permissions } = useAuth();
  const navigate = useNavigate();
  const roles = extractUserRoles(user);
  const isAdmin = Boolean(user?.is_superuser) || roles.includes('superadmin') || roles.includes('admin');
  const isCoordinador = roles.includes('coordinador_programa');
  const isDocente = roles.includes('docente');
  const isSecretaria = roles.includes('secretaria_programa') || roles.includes('secretaria_academica');
  const isCaja = roles.includes('caja_tesoreria');
  const isDirector = roles.includes('director');

  const goTo = (path, legacyView) => {
    if (onNavigate && legacyView) onNavigate(legacyView);
    navigate(path);
  };

  const { data: periodos = [], isLoading: loadingPeriodos } = useQuery({
    queryKey: ['periodos'],
    queryFn: () => safeRequest('/api/mod-programas-estudio/periodos', []),
  });

  const { data: programas = [] } = useQuery({
    queryKey: ['programas'],
    queryFn: () => safeRequest('/api/mod-programas-estudio/programas', []),
  });

  const periodoActivo = useMemo(() => {
    const list = Array.isArray(periodos) ? periodos : [];
    return (
      list.find((p) => ['matricula_abierta', 'en_curso', 'activo'].includes(String(p.estado || '').toLowerCase())) ||
      list[0] ||
      null
    );
  }, [periodos]);

  const { data: adminStatus } = useQuery({
    queryKey: ['core', 'status'],
    queryFn: () => apiClient.getSystemStatus().catch(() => null),
    enabled: isAdmin,
  });

  const { data: adminModules } = useQuery({
    queryKey: ['core', 'modules'],
    queryFn: () => apiClient.getModules().catch(() => ({ modules: [] })),
    enabled: isAdmin,
  });

  const { data: docCarga = [] } = useQuery({
    queryKey: ['docente', user?.id, 'carga'],
    queryFn: () => safeRequest(`/api/mod-programas-estudio/docentes/${user.id}/carga-lectiva`, []),
    enabled: isDocente && Boolean(user?.id),
  });

  const { data: coordActas } = useQuery({
    queryKey: ['coordinacion', 'actas', periodoActivo?.id, user?.programa_id],
    queryFn: () =>
      safeRequest(
        `/api/mod-evaluacion/actas/periodo/${periodoActivo.id}/programa/${user.programa_id}`,
        null
      ),
    enabled: isCoordinador && Boolean(periodoActivo?.id) && Boolean(user?.programa_id),
  });

  const { data: estudiantes = [] } = useQuery({
    queryKey: ['estudiantes', 'home', user?.programa_id, periodoActivo?.id],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (user?.programa_id) qs.set('programa_id', user.programa_id);
      if (periodoActivo?.id && roles.includes('secretaria_programa')) qs.set('periodo_id', periodoActivo.id);
      return safeRequest(`/api/mod-gestion-academica/estudiantes/${qs.toString() ? `?${qs}` : ''}`, []);
    },
    enabled: isSecretaria || roles.includes('admin_admision'),
  });

  const { data: pagosCaja = [] } = useQuery({
    queryKey: ['tesoreria', 'pagos'],
    queryFn: () => safeRequest('/api/mod-gestion-academica/tesoreria/pagos', []),
    enabled: isCaja,
  });

  const { data: incorporaciones = [] } = useQuery({
    queryKey: ['incorporaciones', 'home'],
    queryFn: () => safeRequest('/api/mod-gestion-academica/incorporaciones/', []),
    enabled: isAdmin || isCoordinador || isSecretaria || isDirector,
  });

  const pendientesValidacion = useMemo(() => {
    const list = Array.isArray(incorporaciones) ? incorporaciones : [];
    if (isAdmin) {
      return list.filter((e) =>
        ['en_revision_coordinacion', 'en_revision_secretaria', 'en_revision_direccion'].includes(e.estado)
      ).length;
    }
    if (isCoordinador) return list.filter((e) => e.estado === 'en_revision_coordinacion').length;
    if (roles.includes('secretaria_academica')) return list.filter((e) => e.estado === 'en_revision_secretaria').length;
    if (isDirector) return list.filter((e) => e.estado === 'en_revision_direccion').length;
    return list.filter((e) => e.estado === 'observado').length;
  }, [incorporaciones, isAdmin, isCoordinador, isDirector, roles]);

  const miPrograma = useMemo(
    () => (Array.isArray(programas) ? programas.find((p) => String(p.id) === String(user?.programa_id)) : null),
    [programas, user?.programa_id]
  );

  const actasCargas = coordActas?.cargas || [];
  const actasAbiertas = actasCargas.filter((c) => !c.acta_cerrada).length;
  const actasCerradas = actasCargas.filter((c) => c.acta_cerrada).length;
  const docentesCargasPeriodo = Array.isArray(docCarga)
    ? docCarga.filter((c) => !periodoActivo || String(c.periodo_id) === String(periodoActivo.id))
    : [];

  const recaudacionHoy = useMemo(() => {
    const hoy = new Date().toISOString().slice(0, 10);
    return (Array.isArray(pagosCaja) ? pagosCaja : [])
      .filter((p) => String(p.fecha || p.created_at || '').slice(0, 10) === hoy)
      .reduce((acc, p) => acc + Number(p.monto || p.total || 0), 0);
  }, [pagosCaja]);

  return (
    <div className="space-y-6 animate-fade-in">
      <ModuleHero
        eyebrow="SIGA 360° · Panel de Inicio"
        title="Hola,"
        accent={user?.full_name || 'Usuario'}
        subtitle={
          miPrograma
            ? `Programa asignado: ${miPrograma.nombre}${periodoActivo ? ` · Periodo activo ${periodoActivo.codigo}` : ''}`
            : `Ecosistema Académico del IESTP Suiza${periodoActivo ? ` · Periodo activo ${periodoActivo.codigo}` : ''}`
        }
        icon={GraduationCap}
        showLogo
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {periodoActivo && (
              <StatusPill tone="success" dot pulse>
                {periodoActivo.codigo} · {String(periodoActivo.estado || '').replace(/_/g, ' ')}
              </StatusPill>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
              <ShieldCheck size={14} />
              {permissions.length} permisos
            </span>
          </div>
        }
      />

      {loadingPeriodos ? (
        <SkeletonLoader variant="cards" rows={3} />
      ) : (
        <>
          {/* KPIs accionables por rol */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {isAdmin && (
              <>
                <KpiCard
                  label="Microservicios Activos"
                  value={`${adminStatus?.modules?.healthy ?? adminModules?.modules?.length ?? 7}/${adminStatus?.modules?.total ?? 7}`}
                  hint="Core Gateway + 7 módulos independientes"
                  icon={Boxes}
                  tone="primary"
                  actionLabel="Administrar sistema"
                  onClick={() => goTo('/admin', 'admin')}
                />
                <KpiCard
                  label="Carreras y Planes"
                  value={Array.isArray(programas) ? programas.length : 0}
                  hint={periodoActivo ? `Periodo vigente: ${periodoActivo.codigo}` : 'Sin periodos configurados'}
                  icon={Calendar}
                  tone="success"
                  actionLabel="Gestionar programas"
                  onClick={() => goTo('/academico', 'academic')}
                />
                <KpiCard
                  label="Flujo Visual de Matrícula"
                  value="8 Estaciones"
                  hint="Mapa vivo de admisión, restricciones y boletas QR"
                  icon={Workflow}
                  tone="info"
                  actionLabel="Abrir mapa interactivo"
                  onClick={() => goTo('/matricula', 'enrollment')}
                />
              </>
            )}

            {isCoordinador && !isAdmin && (
              <>
                <KpiCard
                  label="Actas Abiertas"
                  value={actasAbiertas}
                  hint={`${actasCerradas} actas consolidadas en ${periodoActivo?.codigo || 'el periodo'}`}
                  icon={FileCheck}
                  tone={actasAbiertas > 0 ? 'warning' : 'success'}
                  actionLabel="Ir a Control de Actas"
                  onClick={() => goTo('/coordinacion?tab=actas', 'coordinator_academic')}
                />
                <KpiCard
                  label="Carga Lectiva del Programa"
                  value={actasCargas.length}
                  hint={miPrograma?.nombre || 'Asignación docente y horarios'}
                  icon={ClipboardCheck}
                  tone="primary"
                  actionLabel="Gestionar carga y horarios"
                  onClick={() => goTo('/coordinacion', 'coordinator_academic')}
                />
                <KpiCard
                  label="Supervisión de Notas"
                  value={actasCargas.length > 0 ? `${Math.round((actasCerradas / actasCargas.length) * 100)}%` : '0%'}
                  hint="Avance global de actas cerradas"
                  icon={Activity}
                  tone="info"
                  actionLabel="Supervisar avance"
                  onClick={() => goTo('/supervision-actas', 'coordinator_eval')}
                />
              </>
            )}

            {isDocente && !isAdmin && (
              <>
                <KpiCard
                  label="Unidades Asignadas"
                  value={docentesCargasPeriodo.length}
                  hint={periodoActivo ? `Periodo ${periodoActivo.codigo}` : 'Carga lectiva docente'}
                  icon={LineChart}
                  tone="primary"
                  actionLabel="Registrar calificaciones"
                  onClick={() => goTo('/docente', 'evaluation')}
                />
                <KpiCard
                  label="Sílabos y Plan de Trabajo"
                  value="Documentación"
                  hint="Sube archivos PDF/Word para revisión del coordinador"
                  icon={BookOpen}
                  tone="info"
                  actionLabel="Ir a Planificación"
                  onClick={() => goTo('/docente?tab=planificacion', 'evaluation')}
                />
                <KpiCard
                  label="Nota Mínima MINEDU"
                  value=">= 13"
                  hint="Sistema vigesimal (0–20) con validación en vivo"
                  icon={CheckCircle2}
                  tone="success"
                />
              </>
            )}

            {isSecretaria && !isAdmin && (
              <>
                <KpiCard
                  label="Estudiantes Habilitados"
                  value={Array.isArray(estudiantes) ? estudiantes.length : 0}
                  hint={
                    periodoActivo
                      ? `Listado para ${periodoActivo.codigo}`
                      : 'Padrón institucional'
                  }
                  icon={Users}
                  tone="primary"
                  actionLabel="Ver padrón completo"
                  onClick={() => goTo('/estudiantes', 'students')}
                />
                <KpiCard
                  label="Proceso de Matrícula"
                  value={periodoActivo?.codigo || 'Sin periodo'}
                  hint="Asistente guiado, casuísticas y mapa interactivo"
                  icon={Workflow}
                  tone="success"
                  actionLabel="Ir a Matrícula 360°"
                  onClick={() => goTo('/matricula', 'enrollment')}
                />
                <KpiCard
                  label="Trámites y Becas"
                  value="Gestión"
                  hint="Solicitudes, convalidaciones y beneficios"
                  icon={ClipboardList}
                  tone="info"
                  actionLabel="Revisar trámites"
                  onClick={() => goTo('/tramites', 'tramites')}
                />
                {roles.includes('secretaria_academica') && (
                  <KpiCard
                    label="Secretaría Académica"
                    value={pendientesValidacion}
                    hint="Expedientes especiales esperando tu visto bueno"
                    icon={ShieldCheck}
                    tone={pendientesValidacion > 0 ? 'warning' : 'success'}
                    actionLabel="Validar expedientes"
                    onClick={() => goTo('/validacion-incorporaciones', 'validacion_incorporaciones')}
                  />
                )}
              </>
            )}

            {isCaja && !isAdmin && (
              <>
                <KpiCard
                  label="Recaudación del Día"
                  value={`S/ ${recaudacionHoy.toFixed(2)}`}
                  hint="Cobros registrados en la fecha actual"
                  icon={CreditCard}
                  tone="success"
                  actionLabel="Abrir Ventanilla de Caja"
                  onClick={() => goTo('/finanzas', 'finanzas')}
                />
                <KpiCard
                  label="Comprobantes Emitidos"
                  value={Array.isArray(pagosCaja) ? pagosCaja.length : 0}
                  hint="Historial total de recibos con sello QR"
                  icon={Server}
                  tone="primary"
                  actionLabel="Ver Libro Diario y Arqueo"
                  onClick={() => goTo('/finanzas?tab=historial', 'finanzas')}
                />
              </>
            )}

            {isDirector && !isAdmin && (
              <>
                <KpiCard
                  label="Programas de Estudio"
                  value={Array.isArray(programas) ? programas.length : 0}
                  hint="Catálogo oficial de carreras y mallas"
                  icon={GraduationCap}
                  tone="primary"
                  actionLabel="Abrir Gestión Central"
                  onClick={() => goTo('/academico', 'academic')}
                />
                <KpiCard
                  label="Supervisión de Actas"
                  value={periodoActivo?.codigo || 'Periodo'}
                  hint="Seguimiento institucional de evaluación"
                  icon={CheckCircle2}
                  tone="success"
                  actionLabel="Revisar actas"
                  onClick={() => goTo('/supervision-actas', 'coordinator_eval')}
                />
                <KpiCard
                  label="Validación Dirección"
                  value={pendientesValidacion}
                  hint="Traslados y convalidaciones pendientes de V°B°"
                  icon={ShieldCheck}
                  tone={pendientesValidacion > 0 ? 'warning' : 'success'}
                  actionLabel="Ir a validación"
                  onClick={() => goTo('/validacion-incorporaciones', 'validacion_incorporaciones')}
                />
              </>
            )}
          </div>

          {/* Accesos rápidos Bento */}
          <section className="glass-card p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Accesos Directos de Operación
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Usa también <kbd className="px-1.5 py-0.5 rounded border border-line bg-slate-light font-mono text-[11px]">Ctrl + K</kbd> para saltar a cualquier módulo desde el teclado.
                </p>
              </div>
              <Rocket size={18} className="text-primary shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(isAdmin || isSecretaria || isDirector) && (
                <button
                  type="button"
                  onClick={() => goTo('/matricula', 'enrollment')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Mapa Interactivo de Matrícula
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Flujo de 8 estaciones y asistente guiado
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}

              {(isAdmin || isCoordinador) && (
                <button
                  type="button"
                  onClick={() => goTo('/coordinacion', 'coordinator_academic')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Coordinación de Programa
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Carga lectiva, horarios, sílabos y actas
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}

              {(isAdmin || isDocente) && (
                <button
                  type="button"
                  onClick={() => goTo('/docente', 'evaluation')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Registro de Notas Docente
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Evaluación vigesimal, dictado por voz y actas
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}

              {(isAdmin || isSecretaria || isDirector) && (
                <button
                  type="button"
                  onClick={() => goTo('/validacion-incorporaciones', 'validacion_incorporaciones')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Secretaría Académica ({pendientesValidacion})
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Fiscalización de históricos, traslados y convalidaciones
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}

              {(isAdmin || isCaja) && (
                <button
                  type="button"
                  onClick={() => goTo('/finanzas', 'finanzas')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Ventanilla de Caja y Arqueo
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Cobros TUPA, QR Yape/Plin y Libro Diario
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => goTo('/mi-portal', 'report_card')}
                  className="p-4 rounded-xl border border-line bg-slate-light/60 hover:bg-primary-soft/50 hover:border-primary/40 text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Portal / Boletín Estudiantil
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Consulta de notas e impresión oficial A4
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400 group-hover:text-primary shrink-0" />
                </button>
              )}
            </div>
          </section>

          {/* Estado de los 7 microservicios solo para Admin */}
          {isAdmin && Array.isArray(adminModules?.modules) && adminModules.modules.length > 0 && (
            <section className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Arquitectura Activa (Core + Microservicios)
                </h3>
                <StatusPill tone="success" dot>
                  {adminModules.modules.length} módulos conectados
                </StatusPill>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {adminModules.modules.map((mod) => (
                  <div
                    key={mod.name}
                    className="p-3.5 rounded-xl border border-line bg-slate-light/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold font-mono truncate text-slate-900 dark:text-slate-100">
                        {mod.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        v{mod.version || '1.0'}
                      </p>
                    </div>
                    <StatusPill tone={mod.status === 'healthy' ? 'success' : 'warning'} dot>
                      {mod.status || 'ok'}
                    </StatusPill>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
