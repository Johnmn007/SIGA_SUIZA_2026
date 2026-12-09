import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../core/api/client';
import { useAuth } from '../../core/auth/useAuth';
import { useToast } from '../../core/ui/ToastContext';
import { extractUserRoles } from '../../app/navigation/navConfig';
import { EmptyState, SideDrawer, StatusPill } from '../../shared/ui';

const ESTADO_META = {
  en_revision_coordinacion: { label: 'En Coordinación', tone: 'warning' },
  en_revision_secretaria: { label: 'En Secretaría Acad.', tone: 'primary' },
  en_revision_direccion: { label: 'En Dirección', tone: 'info' },
  observado: { label: 'Observado', tone: 'warning' },
  aprobado: { label: 'Aprobado / Habilitado', tone: 'success' },
  rechazado: { label: 'Rechazado', tone: 'danger' },
};

export function IncorporacionesPanel({ scope = 'coordinador' }) {
  const { user } = useAuth();
  const toast = useToast();
  const roles = extractUserRoles(user);
  const isAdmin = Boolean(user?.is_superuser) || roles.some((r) => ['superadmin', 'admin'].includes(r));

  const [expedientes, setExpedientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState(() => {
    if (scope === 'coordinador') return 'en_revision_coordinacion';
    if (roles.includes('director') && !isAdmin) return 'en_revision_direccion';
    if (roles.includes('secretaria_academica') && !isAdmin) return 'en_revision_secretaria';
    return 'todos';
  });
  const [selected, setSelected] = useState(null);
  const [comentario, setComentario] = useState('');
  const [processing, setProcessing] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.request('/api/mod-gestion-academica/incorporaciones/');
      setExpedientes(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error(e.message || 'No se pudieron cargar los expedientes.');
      setExpedientes([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const counts = useMemo(() => {
    const c = {
      todos: expedientes.length,
      en_revision_coordinacion: 0,
      en_revision_secretaria: 0,
      en_revision_direccion: 0,
      observado: 0,
      aprobado: 0,
      rechazado: 0,
    };
    expedientes.forEach((e) => {
      if (e.estado in c) c[e.estado] += 1;
    });
    return c;
  }, [expedientes]);

  const filtrados = useMemo(
    () => (filtroEstado === 'todos' ? expedientes : expedientes.filter((e) => e.estado === filtroEstado)),
    [expedientes, filtroEstado]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const canReview = (exp) => {
    if (!exp) return false;
    if (isAdmin && ['en_revision_coordinacion', 'en_revision_secretaria', 'en_revision_direccion'].includes(exp.estado)) {
      return true;
    }
    if (exp.estado === 'en_revision_coordinacion' && roles.includes('coordinador_programa')) return true;
    if (exp.estado === 'en_revision_secretaria' && roles.includes('secretaria_academica')) return true;
    if (exp.estado === 'en_revision_direccion' && roles.includes('director')) return true;
    return false;
  };

  const handleRevisar = async (accion) => {
    if (!selected) return;
    if ((accion === 'observar' || accion === 'rechazar') && !comentario.trim()) {
      toast.warning('Debes ingresar un motivo o comentario para observar o rechazar.');
      return;
    }
    setProcessing(true);
    try {
      const updated = await apiClient.request(
        `/api/mod-gestion-academica/incorporaciones/${selected.id}/revisar`,
        {
          method: 'POST',
          body: JSON.stringify({ accion, comentario: comentario.trim() || null }),
        }
      );
      toast.success(
        accion === 'aprobar'
          ? 'Validación registrada correctamente.'
          : accion === 'observar'
          ? 'Expediente observado para subsanación.'
          : 'Expediente rechazado.'
      );
      setComentario('');
      setSelected(updated);
      cargar();
    } catch (e) {
      toast.error(e.message || 'No se pudo procesar la revisión.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h4 className="text-sm font-bold text-slate-text">
              Fiscalización de Incorporaciones Especiales
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Revisa y valida históricos sin registro previo, traslados, convalidaciones y reingresos.
            </p>
          </div>
        </div>

        <div className="w-full flex flex-wrap gap-1.5 pt-1">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'en_revision_coordinacion', label: '1. En Coordinación' },
            { id: 'en_revision_secretaria', label: '2. En Secretaría Acad.' },
            { id: 'en_revision_direccion', label: '3. En Dirección' },
            { id: 'observado', label: 'Observados' },
            { id: 'aprobado', label: 'Aprobados' },
          ].map((pill) => {
            const active = filtroEstado === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFiltroEstado(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-slate-light text-slate-600 dark:text-slate-300 border-line hover:border-primary/40'
                }`}
              >
                <span>{pill.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-data ${active ? 'bg-white/20 text-white' : 'bg-surface border border-line'}`}>
                  {counts[pill.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Cargando expedientes...</div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Sin expedientes en esta bandeja"
          description="No hay solicitudes de incorporación especial pendientes bajo el filtro actual."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtrados.map((exp) => {
            const meta = ESTADO_META[exp.estado] || { label: exp.estado, tone: 'neutral' };
            const est = exp.estudiante || {};
            return (
              <div
                key={exp.id}
                className="glass-card p-4 flex flex-col justify-between gap-3 border border-line hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono font-bold text-primary">
                      EXP #{exp.id} · {exp.tipo_etiqueta}
                    </span>
                    <h5 className="text-sm font-bold text-slate-text truncate mt-0.5">
                      {est.apellidos}, {est.nombres}
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      DNI {est.dni} · Cód. {est.codigo_estudiante} · Ciclo {exp.ciclo_destino}
                    </p>
                  </div>
                  <StatusPill tone={meta.tone} dot>
                    {meta.label}
                  </StatusPill>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <p>
                    <b>Resolución / Acta:</b> {exp.numero_resolucion || 'Sin resolución'}
                  </p>
                  <p>
                    <b>Unidades cargadas:</b> {(exp.detalles || []).length} · <b>Registró:</b> {exp.registrado_por_nombre || '—'}
                  </p>
                </div>

                <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    {canReview(exp) ? 'Requiere tu revisión' : 'Solo lectura / otro despacho'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setComentario('');
                      setSelected(exp);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-primary-soft text-primary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={14} />
                    <span>Inspeccionar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SideDrawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Expediente #${selected.id} · ${selected.tipo_etiqueta}` : 'Expediente'}
        subtitle={
          selected?.estudiante
            ? `${selected.estudiante.apellidos}, ${selected.estudiante.nombres} · DNI ${selected.estudiante.dni}`
            : ''
        }
        size="lg"
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-light border border-line">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">Estado Actual</p>
                <p className="text-sm font-extrabold text-slate-text mt-0.5">
                  {ESTADO_META[selected.estado]?.label || selected.estado}
                </p>
              </div>
              <StatusPill tone={ESTADO_META[selected.estado]?.tone || 'neutral'} dot>
                Ciclo destino: {selected.ciclo_destino}
              </StatusPill>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl border border-line bg-surface">
              <p><b>Resolución / Sustento:</b> {selected.numero_resolucion || '—'}</p>
              <p><b>Fecha emisión:</b> {selected.fecha_emision || '—'}</p>
              <p><b>Institución origen:</b> {selected.institucion_origen || 'IESTP Suiza'}</p>
              <p><b>Carrera origen:</b> {selected.carrera_origen || '—'}</p>
              {selected.observaciones && (
                <p className="sm:col-span-2 text-slate-600 dark:text-slate-300">
                  <b>Observaciones:</b> {selected.observaciones}
                </p>
              )}
            </div>

            <div>
              <h6 className="font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <FileCheck2 size={14} className="text-primary" />
                Unidades Didácticas Declaradas ({(selected.detalles || []).length})
              </h6>
              {(selected.detalles || []).length === 0 ? (
                <p className="text-slate-400 italic">No se adjuntaron unidades previas detalladas.</p>
              ) : (
                <div className="border border-line rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-light border-b border-line">
                      <tr>
                        <th className="py-2 px-3">UD ID / Origen</th>
                        <th className="py-2 px-3">Ciclo</th>
                        <th className="py-2 px-3">Estado</th>
                        <th className="py-2 px-3 text-right">Nota</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {selected.detalles.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 px-3">
                            <span className="font-semibold">UD #{d.unidad_didactica_id}</span>
                            {d.curso_origen && <span className="block text-[11px] text-slate-400">Origen: {d.curso_origen}</span>}
                          </td>
                          <td className="py-2 px-3">Ciclo {d.ciclo || '—'}</td>
                          <td className="py-2 px-3 uppercase font-bold">{d.estado_curso}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold tabular-data">
                            {d.nota ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h6 className="font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Clock size={14} className="text-primary" />
                Trazabilidad de Registro y Validaciones
              </h6>
              <div className="space-y-2">
                {(selected.trazabilidad || []).map((ev, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-line bg-slate-light/60 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-text">
                        {ev.accion?.toUpperCase()} · {ev.usuario_nombre} ({ev.rol})
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{ev.comentario}</p>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {String(ev.fecha || '').slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {canReview(selected) && (
              <div className="p-4 rounded-xl border-2 border-primary/30 bg-primary-soft/30 space-y-3">
                <p className="font-extrabold text-primary uppercase tracking-wide">
                  Emitir Dictamen de este Despacho
                </p>
                <textarea
                  rows={2}
                  className="input-field text-xs"
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  placeholder="Comentario de validación (obligatorio si observas o rechazas)..."
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleRevisar('aprobar')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 size={15} />
                    <span>Aprobar Etapa</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleRevisar('observar')}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <AlertTriangle size={15} />
                    <span>Observar (Subsanar)</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleRevisar('rechazar')}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle size={15} />
                    <span>Rechazar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
