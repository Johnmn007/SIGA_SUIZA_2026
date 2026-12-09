import { Fragment, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { apiClient } from '../../core/api/client';
import { useToast } from '../../core/ui/ToastContext';

const TIPOS_INCORPORACION = [
  {
    id: 'historico_regularizacion',
    titulo: 'Histórico del IESTP (sin registro)',
    desc: 'Alumno antiguo que estudió periodos anteriores y se incorpora a la malla en SIGA.',
    requiereDirDefault: false,
  },
  {
    id: 'traslado_externo',
    titulo: 'Traslado Externo',
    desc: 'Proviene de otro instituto o universidad con resolución y convalidación de cursos.',
    requiereDirDefault: true,
  },
  {
    id: 'traslado_interno',
    titulo: 'Traslado Interno',
    desc: 'Cambio de programa de estudio dentro del IESTP Suiza con reconocimiento de unidades.',
    requiereDirDefault: true,
  },
  {
    id: 'convalidacion',
    titulo: 'Convalidación',
    desc: 'Reconocimiento de unidades didácticas por segunda carrera, plan previo o experiencia.',
    requiereDirDefault: true,
  },
  {
    id: 'reingreso',
    titulo: 'Reingreso / Reserva',
    desc: 'Retorno de estudiante que interrumpió estudios o reservó matrícula previamente.',
    requiereDirDefault: false,
  },
];

const STEPS = [
  { id: 1, label: 'Modalidad y Carrera', icon: Layers },
  { id: 2, label: 'Identidad', icon: UserCheck },
  { id: 3, label: 'Respaldo', icon: FileCheck2 },
  { id: 4, label: 'Cursos y Notas', icon: BookOpen },
  { id: 5, label: 'Fiscalización', icon: ShieldCheck },
];

export function SpecialIncorporationModal({
  isOpen,
  onClose,
  onSuccess,
  programas = [],
  existingStudents = [],
  initialExpediente = null,
  defaultProgramaId = '',
}) {
  const toast = useToast();
  const isSubsanacion = Boolean(initialExpediente?.id);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [planes, setPlanes] = useState([]);
  const [periodos, setPeriodos] = useState([]);
  const [malla, setMalla] = useState([]);
  const [loadingMalla, setLoadingMalla] = useState(false);

  const [tipo, setTipo] = useState('historico_regularizacion');
  const [programaId, setProgramaId] = useState(String(defaultProgramaId || ''));
  const [planOrigenId, setPlanOrigenId] = useState('');
  const [cicloDestino, setCicloDestino] = useState(2);
  const [periodoObjetivoId, setPeriodoObjetivoId] = useState('');
  const [requiereDireccion, setRequiereDireccion] = useState(false);

  const [vincularExistente, setVincularExistente] = useState(false);
  const [estudianteExistenteId, setEstudianteExistenteId] = useState('');
  const [estForm, setEstForm] = useState({
    codigo_estudiante: `${new Date().getFullYear()}-HIST001`,
    dni: '',
    nombres: '',
    apellidos: '',
    fecha_nacimiento: '',
    email_personal: '',
    celular: '',
    direccion_domicilio: '',
    pago_matricula: false,
    documentos_completos: true,
  });

  const [docForm, setDocForm] = useState({
    numero_resolucion: '',
    fecha_emision: new Date().toISOString().slice(0, 10),
    institucion_origen: '',
    carrera_origen: '',
    observaciones: '',
  });

  // Mapa { [unidad_didactica_id]: { seleccionado, estado_curso, nota, curso_origen, periodo_referencia, ciclo, creditos, nombre } }
  const [unidadesMap, setUnidadesMap] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setFormError('');

    Promise.all([
      apiClient.request('/api/mod-planes-estudio/planes/').catch(() => []),
      apiClient.request('/api/mod-programas-estudio/periodos').catch(() => []),
    ]).then(([pls, pers]) => {
      setPlanes(Array.isArray(pls) ? pls : []);
      setPeriodos(Array.isArray(pers) ? pers : []);
    });

    if (initialExpediente) {
      const est = initialExpediente.estudiante || {};
      setTipo(initialExpediente.tipo_incorporacion || 'historico_regularizacion');
      setProgramaId(String(initialExpediente.programa_id || ''));
      setPlanOrigenId(initialExpediente.plan_origen_id ? String(initialExpediente.plan_origen_id) : '');
      setCicloDestino(initialExpediente.ciclo_destino || 2);
      setPeriodoObjetivoId(initialExpediente.periodo_objetivo_id ? String(initialExpediente.periodo_objetivo_id) : '');
      setRequiereDireccion(Boolean(initialExpediente.requiere_direccion));
      setVincularExistente(true);
      setEstudianteExistenteId(String(initialExpediente.estudiante_id));
      setEstForm({
        codigo_estudiante: est.codigo_estudiante || initialExpediente.codigo_historico || '',
        dni: est.dni || '',
        nombres: est.nombres || '',
        apellidos: est.apellidos || '',
        fecha_nacimiento: '',
        email_personal: est.email_personal || '',
        celular: '',
        direccion_domicilio: '',
        pago_matricula: false,
        documentos_completos: true,
      });
      setDocForm({
        numero_resolucion: initialExpediente.numero_resolucion || '',
        fecha_emision: initialExpediente.fecha_emision || new Date().toISOString().slice(0, 10),
        institucion_origen: initialExpediente.institucion_origen || '',
        carrera_origen: initialExpediente.carrera_origen || '',
        observaciones: initialExpediente.observaciones || '',
      });
      const preMap = {};
      (initialExpediente.detalles || []).forEach((d) => {
        preMap[d.unidad_didactica_id] = {
          seleccionado: true,
          estado_curso: d.estado_curso || 'aprobado',
          nota: d.nota !== null && d.nota !== undefined ? String(d.nota) : '14',
          curso_origen: d.curso_origen || '',
          periodo_referencia: d.periodo_referencia || '',
          ciclo: d.ciclo || 1,
          creditos: d.creditos || 0,
        };
      });
      setUnidadesMap(preMap);
    } else {
      setTipo('historico_regularizacion');
      setProgramaId(String(defaultProgramaId || programas[0]?.id || ''));
      setPlanOrigenId('');
      setCicloDestino(2);
      setPeriodoObjetivoId('');
      setRequiereDireccion(false);
      setVincularExistente(false);
      setEstudianteExistenteId('');
      setEstForm({
        codigo_estudiante: `${new Date().getFullYear()}-H${String(Date.now()).slice(-4)}`,
        dni: '',
        nombres: '',
        apellidos: '',
        fecha_nacimiento: '',
        email_personal: '',
        celular: '',
        direccion_domicilio: '',
        pago_matricula: false,
        documentos_completos: true,
      });
      setDocForm({
        numero_resolucion: '',
        fecha_emision: new Date().toISOString().slice(0, 10),
        institucion_origen: '',
        carrera_origen: '',
        observaciones: '',
      });
      setUnidadesMap({});
    }
  }, [isOpen, initialExpediente, defaultProgramaId, programas]);

  useEffect(() => {
    if (!isOpen || !programaId) {
      setMalla([]);
      return;
    }
    let active = true;
    setLoadingMalla(true);
    apiClient
      .request(`/api/mod-programas-estudio/programas/${programaId}/malla`)
      .then((res) => {
        if (!active) return;
        setMalla(Array.isArray(res) ? res : []);
      })
      .catch(() => active && setMalla([]))
      .finally(() => active && setLoadingMalla(false));
    return () => {
      active = false;
    };
  }, [isOpen, programaId]);

  const handleTipoChange = (nuevoTipo) => {
    setTipo(nuevoTipo);
    const meta = TIPOS_INCORPORACION.find((t) => t.id === nuevoTipo);
    setRequiereDireccion(Boolean(meta?.requiereDirDefault));
  };

  const handleSelectExistingStudent = (idStr) => {
    setEstudianteExistenteId(idStr);
    const est = existingStudents.find((s) => String(s.id) === String(idStr));
    if (!est) return;
    if (est.programa_id) setProgramaId(String(est.programa_id));
    setEstForm((prev) => ({
      ...prev,
      codigo_estudiante: est.codigo_estudiante || prev.codigo_estudiante,
      dni: est.dni || prev.dni,
      nombres: est.nombres || prev.nombres,
      apellidos: est.apellidos || prev.apellidos,
      email_personal: est.email_personal || prev.email_personal,
      celular: est.celular || prev.celular,
      direccion_domicilio: est.direccion_domicilio || prev.direccion_domicilio,
      pago_matricula: Boolean(est.pago_matricula),
    }));
  };

  const toggleUnidad = (u, cicloNum) => {
    const defaultEstado =
      tipo === 'traslado_externo' || tipo === 'traslado_interno' || tipo === 'convalidacion'
        ? 'convalidado'
        : 'aprobado';
    setUnidadesMap((prev) => {
      const curr = prev[u.id];
      if (curr?.seleccionado) {
        const next = { ...prev };
        delete next[u.id];
        return next;
      }
      return {
        ...prev,
        [u.id]: {
          seleccionado: true,
          estado_curso: curr?.estado_curso || defaultEstado,
          nota: curr?.nota || '14',
          curso_origen: curr?.curso_origen || (defaultEstado === 'convalidado' ? u.nombre : ''),
          periodo_referencia: curr?.periodo_referencia || '',
          ciclo: cicloNum,
          creditos: Number(u.creditos) || 0,
          nombre: u.nombre,
        },
      };
    });
  };

  const updateUnidadField = (uid, field, value) => {
    setUnidadesMap((prev) => {
      const curr = prev[uid];
      if (!curr) return prev;
      const updated = { ...curr, [field]: value };
      if (field === 'estado_curso' && value === 'desaprobado' && Number(curr.nota) >= 13) {
        updated.nota = '10';
      }
      if (field === 'estado_curso' && value !== 'desaprobado' && Number(curr.nota) < 13) {
        updated.nota = '14';
      }
      return { ...prev, [uid]: updated };
    });
  };

  const marcarCicloCompleto = (modulo, seleccionar) => {
    const defaultEstado =
      tipo === 'traslado_externo' || tipo === 'traslado_interno' || tipo === 'convalidacion'
        ? 'convalidado'
        : 'aprobado';
    const cicloNum = Number(modulo.periodo) || 1;
    setUnidadesMap((prev) => {
      const next = { ...prev };
      (modulo.unidades || []).forEach((u) => {
        if (!seleccionar) {
          delete next[u.id];
        } else {
          next[u.id] = {
            seleccionado: true,
            estado_curso: next[u.id]?.estado_curso || defaultEstado,
            nota: next[u.id]?.nota || '14',
            curso_origen: next[u.id]?.curso_origen || (defaultEstado === 'convalidado' ? u.nombre : ''),
            periodo_referencia: next[u.id]?.periodo_referencia || '',
            ciclo: cicloNum,
            creditos: Number(u.creditos) || 0,
            nombre: u.nombre,
          };
        }
      });
      return next;
    });
  };

  const detallesSeleccionados = useMemo(
    () =>
      Object.entries(unidadesMap)
        .filter(([, v]) => v?.seleccionado)
        .map(([uid, v]) => ({
          unidad_didactica_id: Number(uid),
          ciclo: Number(v.ciclo) || 1,
          curso_origen: v.curso_origen?.trim() || null,
          nota: v.nota === '' || v.nota === null ? null : Number(v.nota),
          creditos: Number(v.creditos) || 0,
          estado_curso: v.estado_curso || 'aprobado',
          periodo_referencia: v.periodo_referencia?.trim() || null,
          _nombre: v.nombre || `UD #${uid}`,
        })),
    [unidadesMap]
  );

  const resumenCreditos = useMemo(() => {
    const aprobadas = detallesSeleccionados.filter((d) => d.estado_curso !== 'desaprobado');
    const desaprobadas = detallesSeleccionados.filter((d) => d.estado_curso === 'desaprobado');
    return {
      totalUnidades: detallesSeleccionados.length,
      aprobadas: aprobadas.length,
      desaprobadas: desaprobadas.length,
      creditosAprobados: aprobadas.reduce((acc, d) => acc + d.creditos, 0),
    };
  }, [detallesSeleccionados]);

  const validateStep = (targetStep) => {
    setFormError('');
    if (targetStep === 1) {
      if (!programaId) return 'Selecciona el programa de estudios destino.';
      if (!estForm.codigo_estudiante.trim()) return 'Ingresa el código histórico o asignado del estudiante.';
    }
    if (targetStep === 2 && !isSubsanacion) {
      if (!/^\d{8}$/.test(estForm.dni.trim())) return 'El DNI debe tener exactamente 8 dígitos numéricos.';
      if (!estForm.nombres.trim() || !estForm.apellidos.trim()) return 'Completa nombres y apellidos del estudiante.';
    }
    if (targetStep === 3) {
      if (tipo === 'traslado_externo' && !docForm.institucion_origen.trim()) {
        return 'Indica la institución de procedencia para el Traslado Externo.';
      }
      if (['traslado_externo', 'traslado_interno', 'convalidacion'].includes(tipo) && !docForm.numero_resolucion.trim()) {
        return 'Ingresa el número de resolución o expediente que sustenta el traslado/convalidación.';
      }
    }
    if (targetStep === 4) {
      for (const d of detallesSeleccionados) {
        if (d.nota !== null && (Number.isNaN(d.nota) || d.nota < 0 || d.nota > 20)) {
          return `La nota de ${d._nombre} debe estar entre 0 y 20.`;
        }
        if (d.estado_curso !== 'desaprobado' && d.nota !== null && d.nota < 13) {
          return `La nota aprobatoria mínima MINEDU es 13 (${d._nombre} tiene ${d.nota}).`;
        }
        if (d.estado_curso === 'desaprobado' && d.nota !== null && d.nota >= 13) {
          return `${d._nombre} está marcada como desaprobada (arrastre), su nota debe ser menor a 13.`;
        }
        if (d.estado_curso === 'convalidado' && !d.curso_origen) {
          return `Indica el curso de origen convalidado para ${d._nombre}.`;
        }
      }
    }
    return '';
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setFormError(err);
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async () => {
    const err = validateStep(4);
    if (err) {
      setFormError(err);
      setStep(4);
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const detallesPayload = detallesSeleccionados.map(({ _nombre, ...rest }) => rest);
      let resp;
      if (isSubsanacion) {
        resp = await apiClient.request(
          `/api/mod-gestion-academica/incorporaciones/${initialExpediente.id}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              plan_origen_id: planOrigenId ? Number(planOrigenId) : null,
              ciclo_destino: Number(cicloDestino) || 1,
              periodo_objetivo_id: periodoObjetivoId ? Number(periodoObjetivoId) : null,
              numero_resolucion: docForm.numero_resolucion.trim() || null,
              fecha_emision: docForm.fecha_emision || null,
              institucion_origen: docForm.institucion_origen.trim() || null,
              carrera_origen: docForm.carrera_origen.trim() || null,
              observaciones: docForm.observaciones.trim() || null,
              detalles: detallesPayload,
            }),
          }
        );
        toast.success('Expediente subsanado y reenviado a Coordinación de Programa.');
      } else {
        resp = await apiClient.request(
          '/api/mod-gestion-academica/estudiantes/incorporacion-especial',
          {
            method: 'POST',
            body: JSON.stringify({
              tipo_incorporacion: tipo,
              plan_origen_id: planOrigenId ? Number(planOrigenId) : null,
              ciclo_destino: Number(cicloDestino) || 1,
              periodo_objetivo_id: periodoObjetivoId ? Number(periodoObjetivoId) : null,
              numero_resolucion: docForm.numero_resolucion.trim() || null,
              fecha_emision: docForm.fecha_emision || null,
              institucion_origen: docForm.institucion_origen.trim() || null,
              carrera_origen: docForm.carrera_origen.trim() || null,
              observaciones: docForm.observaciones.trim() || null,
              requiere_direccion: requiereDireccion,
              estudiante: {
                estudiante_id: vincularExistente && estudianteExistenteId ? Number(estudianteExistenteId) : null,
                vincular_existente: vincularExistente,
                codigo_estudiante: estForm.codigo_estudiante.trim(),
                dni: estForm.dni.trim(),
                nombres: estForm.nombres.trim(),
                apellidos: estForm.apellidos.trim(),
                fecha_nacimiento: estForm.fecha_nacimiento || null,
                programa_id: Number(programaId),
                email_personal: estForm.email_personal.trim() || null,
                celular: estForm.celular.trim() || null,
                direccion_domicilio: estForm.direccion_domicilio.trim() || null,
                pago_matricula: Boolean(estForm.pago_matricula),
                documentos_completos: Boolean(estForm.documentos_completos),
              },
              detalles: detallesPayload,
            }),
          }
        );
        toast.success('Expediente de incorporación creado y enviado a Coordinación para fiscalización.');
      }
      onSuccess?.(resp);
    } catch (e) {
      setFormError(e.message || 'No se pudo guardar el expediente de incorporación.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Registro de Incorporación Especial"
    >
      <div className="bg-surface text-slate-text border border-line rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-5 py-4 border-b border-line bg-gradient-to-r from-[#002D7A] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap size={20} />
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold truncate">
                {isSubsanacion ? `Subsanar Expediente #${initialExpediente.id}` : 'Incorporación Especial y Regularización Histórica'}
              </h3>
              <p className="text-xs text-sky-100/90 truncate">
                Flujo auditado multi-despacho (Históricos, Traslados, Convalidaciones y Reingresos)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        {/* Stepper */}
        <div className="px-5 py-3 border-b border-line bg-slate-light flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const active = step === s.id;
            const done = step > s.id;
            return (
              <Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => (s.id < step ? setStep(s.id) : null)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-primary text-white shadow-xs'
                      : done
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-pointer'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon size={14} />
                  <span>{s.id}. {s.label}</span>
                </button>
                {idx < STEPS.length - 1 && <ChevronRight size={14} className="text-slate-400 shrink-0" />}
              </Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isSubsanacion && initialExpediente.observacion_revision && (
            <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Motivo de observación a subsanar:</p>
                <p className="mt-0.5">{initialExpediente.observacion_revision}</p>
              </div>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-xl border border-red-300 bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="label">Tipo de Incorporación / Procedencia</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {TIPOS_INCORPORACION.map((t) => {
                    const selected = tipo === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isSubsanacion}
                        onClick={() => handleTipoChange(t.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-primary bg-primary-soft/70 ring-2 ring-primary/20'
                            : 'border-line bg-slate-light/50 hover:border-primary/40'
                        } ${isSubsanacion ? 'opacity-70 cursor-not-allowed' : ''}`}
                      >
                        <p className="text-xs font-extrabold text-slate-text">{t.titulo}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                          {t.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="label">Programa de Estudios Destino *</label>
                  <select
                    className="input-field"
                    value={programaId}
                    disabled={isSubsanacion}
                    onChange={(e) => setProgramaId(e.target.value)}
                  >
                    <option value="">-- Seleccione Programa --</option>
                    {programas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Código de Estudiante (Histórico / Asignado) *</label>
                  <input
                    type="text"
                    className="input-field font-mono"
                    disabled={isSubsanacion}
                    value={estForm.codigo_estudiante}
                    onChange={(e) => setEstForm((p) => ({ ...p, codigo_estudiante: e.target.value }))}
                    placeholder="Ej. 2024-001234"
                  />
                </div>

                <div>
                  <label className="label">Ciclo al que se incorpora *</label>
                  <select
                    className="input-field"
                    value={cicloDestino}
                    onChange={(e) => setCicloDestino(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((c) => (
                      <option key={c} value={c}>
                        Ciclo {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Plan de Estudios de Origen (opcional)</label>
                  <select
                    className="input-field"
                    value={planOrigenId}
                    onChange={(e) => setPlanOrigenId(e.target.value)}
                  >
                    <option value="">Plan vigente / No especificado</option>
                    {planes.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.codigo} · {pl.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Periodo Objetivo de Incorporación (ej. 2026-II)</label>
                  <select
                    className="input-field"
                    value={periodoObjetivoId}
                    onChange={(e) => setPeriodoObjetivoId(e.target.value)}
                  >
                    <option value="">-- Cualquier periodo vigente --</option>
                    {periodos.map((per) => (
                      <option key={per.id} value={per.id}>
                        {per.codigo} ({per.estado})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!isSubsanacion && existingStudents.length > 0 && (
                <div className="p-3.5 rounded-xl border border-line bg-slate-light/60 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vincularExistente}
                      onChange={(e) => setVincularExistente(e.target.checked)}
                    />
                    <span>Vincular con un estudiante ya registrado (p. ej. creado previamente como postulante, sin duplicar ficha)</span>
                  </label>
                  {vincularExistente && (
                    <select
                      className="input-field text-xs"
                      value={estudianteExistenteId}
                      onChange={(e) => handleSelectExistingStudent(e.target.value)}
                    >
                      <option value="">-- Buscar estudiante existente --</option>
                      {existingStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.dni} · {s.apellidos}, {s.nombres} ({s.codigo_estudiante} · {s.estado_academico})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="label">DNI / Documento (8 dígitos) *</label>
                <input
                  type="text"
                  maxLength={8}
                  disabled={isSubsanacion || (vincularExistente && Boolean(estudianteExistenteId))}
                  className="input-field font-mono"
                  value={estForm.dni}
                  onChange={(e) => setEstForm((p) => ({ ...p, dni: e.target.value.replace(/\D/g, '') }))}
                  placeholder="8 dígitos"
                />
              </div>
              <div>
                <label className="label">Fecha de Nacimiento</label>
                <input
                  type="date"
                  className="input-field"
                  value={estForm.fecha_nacimiento}
                  onChange={(e) => setEstForm((p) => ({ ...p, fecha_nacimiento: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Nombres *</label>
                <input
                  type="text"
                  className="input-field"
                  value={estForm.nombres}
                  onChange={(e) => setEstForm((p) => ({ ...p, nombres: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Apellidos *</label>
                <input
                  type="text"
                  className="input-field"
                  value={estForm.apellidos}
                  onChange={(e) => setEstForm((p) => ({ ...p, apellidos: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Correo Personal</label>
                <input
                  type="email"
                  className="input-field"
                  value={estForm.email_personal}
                  onChange={(e) => setEstForm((p) => ({ ...p, email_personal: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Celular</label>
                <input
                  type="text"
                  className="input-field"
                  value={estForm.celular}
                  onChange={(e) => setEstForm((p) => ({ ...p, celular: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Dirección de Domicilio</label>
                <input
                  type="text"
                  className="input-field"
                  value={estForm.direccion_domicilio}
                  onChange={(e) => setEstForm((p) => ({ ...p, direccion_domicilio: e.target.value }))}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="label">
                    N° de Resolución / Acta Física {['traslado_externo', 'traslado_interno', 'convalidacion'].includes(tipo) ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    className="input-field font-mono"
                    value={docForm.numero_resolucion}
                    onChange={(e) => setDocForm((p) => ({ ...p, numero_resolucion: e.target.value }))}
                    placeholder="Ej. RD-045-2026-IESTP-SUIZA"
                  />
                </div>
                <div>
                  <label className="label">Fecha de Emisión</label>
                  <input
                    type="date"
                    className="input-field"
                    value={docForm.fecha_emision}
                    onChange={(e) => setDocForm((p) => ({ ...p, fecha_emision: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">
                    Institución de Procedencia {tipo === 'traslado_externo' ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={docForm.institucion_origen}
                    onChange={(e) => setDocForm((p) => ({ ...p, institucion_origen: e.target.value }))}
                    placeholder={tipo === 'traslado_externo' ? 'Nombre del IESTP o Universidad de origen' : 'IESTP Suiza (si aplica)'}
                  />
                </div>
                <div>
                  <label className="label">Carrera / Programa de Origen</label>
                  <input
                    type="text"
                    className="input-field"
                    value={docForm.carrera_origen}
                    onChange={(e) => setDocForm((p) => ({ ...p, carrera_origen: e.target.value }))}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-line bg-slate-light/60 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiereDireccion}
                  disabled={isSubsanacion}
                  onChange={(e) => setRequiereDireccion(e.target.checked)}
                />
                <span>Requerir visto bueno final de Dirección (obligatorio por defecto en Traslados y Convalidaciones)</span>
              </label>

              <div>
                <label className="label">Sustento / Observaciones del Expediente</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={docForm.observaciones}
                  onChange={(e) => setDocForm((p) => ({ ...p, observaciones: e.target.value }))}
                  placeholder="Describe los documentos presentados (certificado visado, actas previas, solicitud, etc.)"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-light border border-line text-xs">
                <span>
                  Marca las unidades didácticas que el alumno ya aprobó, convalidó o jaló (para arrastre).
                </span>
                <span className="font-mono font-bold text-primary tabular-data">
                  {resumenCreditos.totalUnidades} UD seleccionadas · {resumenCreditos.creditosAprobados} CR aprobados
                </span>
              </div>

              {loadingMalla ? (
                <p className="py-8 text-center text-xs text-slate-400">Cargando malla curricular...</p>
              ) : malla.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Este programa no tiene módulos o unidades cargadas todavía. Puedes continuar sin unidades detalladas o crearlas primero en Carreras.
                </p>
              ) : (
                <div className="space-y-4">
                  {malla.map((mod) => {
                    const units = mod.unidades || [];
                    return (
                      <div key={mod.id} className="rounded-xl border border-line bg-surface overflow-hidden">
                        <div className="px-4 py-2.5 bg-slate-light border-b border-line flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-extrabold uppercase tracking-wide text-primary">
                              Ciclo {mod.periodo}
                            </span>
                            <span className="text-xs font-bold ml-2 text-slate-text">{mod.nombre}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => marcarCicloCompleto(mod, true)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                              Marcar ciclo aprobado
                            </button>
                            <button
                              type="button"
                              onClick={() => marcarCicloCompleto(mod, false)}
                              className="px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Limpiar
                            </button>
                          </div>
                        </div>

                        <div className="divide-y divide-line">
                          {units.map((u) => {
                            const entry = unidadesMap[u.id];
                            const selected = Boolean(entry?.seleccionado);
                            return (
                              <div key={u.id} className="p-3 space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      onChange={() => toggleUnidad(u, mod.periodo)}
                                    />
                                    <span className="text-xs font-semibold truncate">{u.nombre}</span>
                                  </label>
                                  <span className="font-mono text-[11px] font-bold text-slate-500 shrink-0 tabular-data">
                                    {u.creditos} CR
                                  </span>
                                </div>

                                {selected && (
                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pl-6">
                                    <select
                                      className="input-field text-xs py-1.5"
                                      value={entry.estado_curso}
                                      onChange={(e) => updateUnidadField(u.id, 'estado_curso', e.target.value)}
                                    >
                                      <option value="aprobado">Aprobado (Histórico)</option>
                                      <option value="convalidado">Convalidado</option>
                                      <option value="desaprobado">Desaprobado (Arrastre)</option>
                                    </select>
                                    <input
                                      type="number"
                                      min={0}
                                      max={20}
                                      step="1"
                                      className="input-field text-xs py-1.5 font-mono"
                                      value={entry.nota}
                                      onChange={(e) => updateUnidadField(u.id, 'nota', e.target.value)}
                                      placeholder="Nota (0-20)"
                                    />
                                    <input
                                      type="text"
                                      className="input-field text-xs py-1.5"
                                      value={entry.periodo_referencia}
                                      onChange={(e) => updateUnidadField(u.id, 'periodo_referencia', e.target.value)}
                                      placeholder="Periodo (ej. 2025-II)"
                                    />
                                    <input
                                      type="text"
                                      className="input-field text-xs py-1.5"
                                      value={entry.curso_origen}
                                      onChange={(e) => updateUnidadField(u.id, 'curso_origen', e.target.value)}
                                      placeholder="Curso origen (si convalida)"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-line bg-slate-light/70 space-y-2 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-primary">
                  Resumen del Expediente Especial
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <p><b>Estudiante:</b> {estForm.apellidos}, {estForm.nombres} (DNI {estForm.dni})</p>
                  <p><b>Código:</b> <span className="font-mono">{estForm.codigo_estudiante}</span></p>
                  <p><b>Tipo:</b> {TIPOS_INCORPORACION.find((t) => t.id === tipo)?.titulo}</p>
                  <p><b>Ciclo destino:</b> Ciclo {cicloDestino}</p>
                  <p><b>Resolución / Acta:</b> {docForm.numero_resolucion || 'Sin documento especificado'}</p>
                  <p><b>Procedencia:</b> {docForm.institucion_origen || 'IESTP Suiza'}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-line bg-surface">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Aprobadas / Convalidadas</p>
                  <p className="text-xl font-extrabold text-emerald-600 tabular-data mt-1">{resumenCreditos.aprobadas}</p>
                </div>
                <div className="p-3 rounded-xl border border-line bg-surface">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Para Arrastre</p>
                  <p className="text-xl font-extrabold text-amber-600 tabular-data mt-1">{resumenCreditos.desaprobadas}</p>
                </div>
                <div className="p-3 rounded-xl border border-line bg-surface">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Créditos Reconocidos</p>
                  <p className="text-xl font-extrabold text-primary tabular-data mt-1">{resumenCreditos.creditosAprobados}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-primary">
                  <ClipboardCheck size={15} />
                  <span>Circuito de Fiscalización Obligatoria</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="px-2.5 py-1 rounded-lg bg-surface border border-line">1. Registro (Secretaría)</span>
                  <ArrowRight size={13} />
                  <span className="px-2.5 py-1 rounded-lg bg-surface border border-line">2. Coordinación de Programa</span>
                  <ArrowRight size={13} />
                  <span className="px-2.5 py-1 rounded-lg bg-surface border border-line">3. Secretaría Académica</span>
                  {requiereDireccion && (
                    <>
                      <ArrowRight size={13} />
                      <span className="px-2.5 py-1 rounded-lg bg-surface border border-line">4. Dirección</span>
                    </>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  El alumno quedará en estado <b>En Validación</b> hasta que los despachos otorguen su visto bueno y sea habilitado para matricularse en periodos intermedios (ej. 2026-II).
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="px-5 py-3.5 border-t border-line bg-slate-light flex items-center justify-between gap-3 shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setStep((s) => s - 1);
              }}
              className="px-4 py-2 rounded-xl border border-line bg-surface text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              ← Anterior
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary inline-flex items-center gap-1.5 text-xs px-5 py-2.5"
            >
              <span>Siguiente Fase</span>
              <ChevronRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="btn-primary inline-flex items-center gap-1.5 text-xs px-5 py-2.5 disabled:opacity-60"
            >
              <Sparkles size={15} />
              <span>{submitting ? 'Enviando Expediente...' : isSubsanacion ? 'Reenviar Subsanación' : 'Enviar a Fiscalización'}</span>
            </button>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
}
