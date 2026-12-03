import { useEffect, useState } from 'react';
import { API_BASE } from '../../core/api/client';
import {
  ArrowRight, BadgeCheck, BookOpen, ClipboardList, GraduationCap,
  Hash, IdCard, RefreshCw,
} from 'lucide-react';

const NOTA_MIN_APROBAR = 13;

/** Vista de inicio del estudiante: los cursos que está llevando en el periodo vigente.
 *  No es un menú del lateral: es la pantalla que se abre al iniciar sesión. */
export function NotasDelCiclo({ onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [intentos, setIntentos] = useState(0);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/mod-gestion-academica/estudiantes/mis-cursos`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        });
        if (!res.ok) {
          throw new Error(res.status === 404
            ? 'Tu cuenta no está vinculada a una ficha de estudiante. Pide a Secretaría que registre tu correo en tu ficha.'
            : `El servicio respondió ${res.status}.`);
        }
        const json = await res.json();
        if (!cancelado) setData(json);
      } catch (e) {
        if (!cancelado) setError(e.message || 'No se pudieron cargar tus cursos.');
      } finally {
        if (!cancelado) setLoading(false);
      }
    })();
    return () => { cancelado = true; };
  }, [intentos]);

  if (loading) return <Esqueleto />;

  if (error) {
    return (
      <div className="animate-fade-in max-w-4xl mx-auto">
        <Membrete />
        <div className="bg-white border border-slate-200 rounded-xl py-16 text-center px-6">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-slate-700 font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => { setError(null); setLoading(true); setIntentos(n => n + 1); }}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            <RefreshCw size={15} /> Reintentar
          </button>
        </div>
      </div>
    );
  }

  const { estudiante = {}, programa, periodo, matricula, cursos = [], resumen = {} } = data || {};
  const iniciales = `${(estudiante.nombres || '').charAt(0)}${(estudiante.apellidos || '').charAt(0)}`.toUpperCase() || 'ES';

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <Membrete />

      {/* Encabezado: periodo y estado de la matrícula */}
      <div className="relative overflow-hidden rounded-xl mb-5 bg-gradient-to-r from-[#001F58] via-primary to-[#00B8FF] text-white shadow-card-lg">
        <span className="absolute -top-16 -right-10 w-52 h-52 rounded-full bg-white/20"></span>
        <span className="absolute -bottom-20 right-36 w-44 h-44 rounded-full bg-white/10"></span>
        <div className="relative px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/25 border border-white/40 flex items-center justify-center flex-shrink-0">
              <BookOpen size={20} strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold uppercase tracking-wider">Notas del Ciclo</h2>
              <p className="text-[11px] text-white/85 font-medium mt-0.5">
                Periodo {periodo?.codigo || '—'} · {resumen.total_cursos || 0} curso{(resumen.total_cursos || 0) !== 1 ? 's' : ''} matriculado{(resumen.total_cursos || 0) !== 1 ? 's' : ''}
                {resumen.creditos ? ` · ${resumen.creditos} créditos` : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider rounded-full px-3 py-1 bg-white/25 border border-white/40 shadow-sm">
              {periodo?.estado?.replace(/_/g, ' ') || 'Periodo'}
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider rounded-full px-3 py-1 border shadow-sm ${
              matricula ? 'bg-emerald-400/90 text-slate-900 border-emerald-200' : 'bg-amber-400/90 text-slate-900 border-amber-200'
            }`}>
              Matrícula {matricula ? (matricula.estado_matricula || 'confirmada') : 'pendiente'}
            </span>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 flex">
          <span className="flex-1 bg-emerald-400"></span>
          <span className="flex-1 bg-amber-400"></span>
          <span className="flex-1 bg-fuchsia-500"></span>
          <span className="flex-1 bg-cyan-400"></span>
        </div>
      </div>

      {/* Datos del estudiante */}
      <section className="bg-white border border-primary/25 shadow-card-lg rounded-xl overflow-hidden mb-5">
        <div className="p-5 flex flex-col sm:flex-row items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-primary border-white ring-4 ring-primary/20 shadow-card-lg text-white flex items-center justify-center text-2xl font-extrabold flex-shrink-0">
            {iniciales}
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 break-words">
              {estudiante.apellidos}, {estudiante.nombres}
            </h3>
            <p className="text-sm font-semibold text-slate-600 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
              <GraduationCap size={15} className="text-primary" />
              {programa?.nombre || 'Programa no registrado'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-bold">
              <Hash size={13} /> {estudiante.codigo_estudiante || '—'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 font-bold">
              <IdCard size={13} /> {estudiante.dni || '—'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
              <BadgeCheck size={13} /> {estudiante.estado_academico || '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Resumen */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <StatCard label="Cursos del periodo" value={resumen.total_cursos ?? 0} tone="text-primary" />
        <StatCard label="Créditos" value={resumen.creditos ?? 0} tone="text-blue-600" />
        <StatCard label="En curso" value={resumen.en_curso ?? 0} tone="text-amber-600" />
        <StatCard
          label="Promedio parcial"
          value={resumen.promedio != null ? resumen.promedio : '—'}
          tone={resumen.promedio != null && resumen.promedio >= NOTA_MIN_APROBAR ? 'text-emerald-600' : 'text-slate-400'}
          hint={resumen.con_notas ? `de ${resumen.con_notas} con nota` : 'sin notas aún'}
        />
      </div>

      {/* Cursos */}
      <section className="bg-white border border-primary/25 shadow-card-lg rounded-xl overflow-hidden mb-5">
        <div className="relative text-white px-5 py-4 bg-gradient-to-r from-[#001F58] via-primary to-[#00B8FF] overflow-hidden">
          <div className="relative flex flex-wrap items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-white/25 border border-white/40 flex items-center justify-center flex-shrink-0">
              <ClipboardList size={18} strokeWidth={2.4} />
            </span>
            <div className="min-w-0 mr-auto">
              <h4 className="font-extrabold text-sm uppercase tracking-wider">Cursos que estás llevando</h4>
              <p className="text-[11px] text-white/80 mt-0.5 font-medium">
                Nota mínima aprobatoria {NOTA_MIN_APROBAR}/20 · las notas se actualizan cuando el docente las registra
              </p>
            </div>
          </div>
        </div>

        {!matricula || cursos.length === 0 ? (
          <div className="py-14 text-center px-6">
            <ClipboardList className="w-9 h-9 text-slate-300 mx-auto mb-3" strokeWidth={1.6} />
            <p className="text-slate-600 font-semibold">
              {matricula
                ? 'Tu matrícula aún no tiene cursos registrados.'
                : 'Aún no tienes una matrícula registrada en este periodo.'}
            </p>
            <p className="text-slate-400 text-sm mt-1.5">
              Acude a Secretaría de Programa para regularizar tu matrícula del periodo {periodo?.codigo || ''}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  <th className="px-4 py-3 font-extrabold w-10">#</th>
                  <th className="px-4 py-3 font-extrabold">Unidad didáctica</th>
                  <th className="px-3 py-3 font-extrabold text-center">Créd.</th>
                  <th className="px-3 py-3 font-extrabold text-center">C1</th>
                  <th className="px-3 py-3 font-extrabold text-center">C2</th>
                  <th className="px-3 py-3 font-extrabold text-center">C3</th>
                  <th className="px-3 py-3 font-extrabold text-center">Final</th>
                  <th className="px-4 py-3 font-extrabold">Estado</th>
                  <th className="px-4 py-3 font-extrabold">Docente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cursos.map((c, idx) => (
                  <tr key={c.unidad_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-semibold text-slate-800 leading-snug">{c.nombre}</p>
                      {(c.ciclo_titulo || c.turno) && (
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                          {[c.ciclo_titulo, c.seccion ? `Sección ${c.seccion}` : null, c.turno || null]
                            .filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center text-sm font-bold text-slate-600">{c.creditos}</td>
                    <td className="px-3 py-3 text-center text-sm font-semibold text-slate-600">{c.nota_c1 ?? '—'}</td>
                    <td className="px-3 py-3 text-center text-sm font-semibold text-slate-600">{c.nota_c2 ?? '—'}</td>
                    <td className="px-3 py-3 text-center text-sm font-semibold text-slate-600">{c.nota_c3 ?? '—'}</td>
                    <td className="px-3 py-3 text-center">
                      <NotaChip nota={c.nota_final ?? c.nota} />
                    </td>
                    <td className="px-4 py-3"><EstadoChip estado={c.estado} /></td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600">{c.docente || 'Por asignar'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px]">
              <span className="text-slate-500 font-semibold">
                {cursos.length} de {cursos.length} cursos del periodo {periodo?.codigo || ''}
              </span>
              <span className="ml-auto text-slate-400 font-semibold">Nota mínima aprobatoria: {NOTA_MIN_APROBAR}</span>
            </div>
          </div>
        )}
      </section>

      {/* Acceso al boletín histórico (Notas por Ciclos) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-xs mb-6">
        <p className="text-sm text-slate-600 text-center sm:text-left">
          ¿Quieres ver todas tus notas por ciclos, promedios y avance del plan?
        </p>
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('report_card')}
          className="btn-primary text-sm px-4 py-2 flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          Ver Boletín de Notas <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

const Membrete = () => (
  <div className="text-center mb-6">
    <div className="flex items-center justify-center gap-2.5 mb-1">
      <span className="text-2xl">🎓</span>
      <h1 className="text-2xl md:text-3xl font-extrabold text-primary tracking-wide">SIGA</h1>
    </div>
    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-[0.28em] mb-3">Sistema de Gestión Académica</p>
    <div className="w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent mb-3"></div>
    <h2 className="text-sm font-bold text-slate-700 uppercase tracking-[0.2em]">Mis Cursos · Periodo en curso</h2>
    <div className="w-16 h-0.5 bg-primary mx-auto mt-2.5"></div>
  </div>
);

function StatCard({ label, value, tone, hint }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
      <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-[0.14em]">{label}</p>
      <p className={`text-3xl font-extrabold leading-none mt-2 ${tone}`}>{value}</p>
      {hint && <p className="text-[10px] text-slate-400 font-semibold mt-1.5">{hint}</p>}
    </div>
  );
}

function NotaChip({ nota }) {
  if (nota === null || nota === undefined) {
    return <span className="text-xs text-slate-300 font-bold">—</span>;
  }
  const aprobado = nota >= NOTA_MIN_APROBAR;
  return (
    <span className={`inline-flex items-center justify-center min-w-[34px] px-2 py-1 rounded-lg border text-sm font-extrabold ${
      aprobado
        ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white border-emerald-500 shadow-card'
        : 'bg-gradient-to-br from-red-500 to-rose-500 text-white border-red-500 shadow-card'
    }`}>
      {nota}
    </span>
  );
}

function EstadoChip({ estado }) {
  const e = (estado || '').toLowerCase();
  let clases = 'bg-slate-100 text-slate-600 border-slate-200';
  let texto = estado || 'Cursando';
  if (['aprobado', 'promovido'].includes(e)) { clases = 'bg-emerald-50 text-emerald-700 border-emerald-300'; texto = 'Aprobado'; }
  else if (['desaprobado', 'reprobado'].includes(e)) { clases = 'bg-red-50 text-red-600 border-red-300'; texto = 'Desaprobado'; }
  else if (['cursando', 'matriculado', 'en_curso', 'en curso'].includes(e)) { clases = 'bg-blue-50 text-blue-700 border-blue-300'; texto = 'En curso'; }
  else if (['retirado', 'suspendido'].includes(e)) { clases = 'bg-amber-50 text-amber-700 border-amber-300'; texto = 'Retirado'; }
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${clases}`}>
      {texto}
    </span>
  );
}

function Esqueleto() {
  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <Membrete />
      <div className="h-24 rounded-xl bg-gradient-to-r from-[#001F58] via-primary to-[#00B8FF] opacity-60 animate-pulse mb-5"></div>
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-5 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 animate-pulse"></div>
        <div className="flex-1 space-y-2.5">
          <div className="h-5 bg-slate-100 rounded w-56 animate-pulse"></div>
          <div className="h-3.5 bg-slate-100 rounded w-72 animate-pulse"></div>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="h-2.5 bg-slate-100 rounded w-20 animate-pulse"></div>
            <div className="h-7 bg-slate-100 rounded w-12 animate-pulse"></div>
          </div>
        ))}
      </div>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="h-12 bg-slate-50 border-b border-slate-200"></div>
        <div className="divide-y divide-slate-100">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-4">
              <div className="h-3.5 bg-slate-100 rounded flex-1 animate-pulse"></div>
              <div className="h-3.5 bg-slate-100 rounded w-10 animate-pulse"></div>
              <div className="h-5 bg-slate-100 rounded-full w-16 animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
