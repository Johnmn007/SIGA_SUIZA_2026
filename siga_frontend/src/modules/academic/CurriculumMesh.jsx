import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '../../core/api/client';
import { useToast } from '../../core/ui/ToastContext';
import { ArrowLeft, X, Plus, Trash2, BookOpen, Clock, Layers, Sparkles, CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { SideDrawer } from '../../shared/ui';

export function CurriculumMesh({ programId, onBack }) {
  const toast = useToast();
  const [malla, setMalla] = useState([]);
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCycle, setSelectedCycle] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  
  // Modals state
  const [showAddModule, setShowAddModule] = useState(false);
  const [newModule, setNewModule] = useState({ nombre: '', periodo: 1 });
  const [moduleError, setModuleError] = useState('');
  const [savingModule, setSavingModule] = useState(false);
  
  const [showAddUnit, setShowAddUnit] = useState({ show: false, moduloId: null, moduloNombre: '' });
  const [newUnit, setNewUnit] = useState({
    nombre: '',
    creditos: 3,
    horas_teoria: 2,
    horas_practica: 2,
    orden: 1
  });
  const [savingUnit, setSavingUnit] = useState(false);

  const nameInputRef = useRef(null);
  const triggerRef = useRef(null);

  const openAddModule = (e) => {
    triggerRef.current = e?.currentTarget || document.activeElement;
    setModuleError('');
    setShowAddModule(true);
  };

  const fetchMalla = async () => {
    setLoading(true);
    try {
      const [mallaRes, programRes] = await Promise.all([
        apiClient.request(`/api/mod-programas-estudio/programas/${programId}/malla`),
        apiClient.request(`/api/mod-programas-estudio/programas/${programId}`)
      ]);
      setMalla(mallaRes || []);
      setProgram(programRes || null);
    } catch (error) {
      console.error('Error fetching mesh:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchMalla();
  }, [programId]);

  useEffect(() => {
    if (!showAddModule) return;

    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowAddModule(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    nameInputRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
      window.removeEventListener('keydown', handleKeyDown);
      const trigger = triggerRef.current;
      if (trigger && typeof trigger.focus === 'function' && document.contains(trigger)) {
        trigger.focus();
      }
    };
  }, [showAddModule]);

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (savingModule) return;
    setSavingModule(true);
    setModuleError('');
    try {
      await apiClient.request(`/api/mod-programas-estudio/programas/${programId}/modulos`, {
        method: 'POST',
        body: JSON.stringify({
          nombre: newModule.nombre.trim(),
          periodo: parseInt(newModule.periodo, 10)
        })
      });
      toast.success('Módulo creado correctamente');
      setShowAddModule(false);
      setNewModule({ nombre: '', periodo: 1 });
      fetchMalla();
    } catch (error) {
      console.error('Error adding module:', error);
      const apiDetail = typeof error?.message === 'string'
        && error.message
        && !error.message.startsWith('HTTP error!')
        ? error.message
        : null;
      setModuleError(apiDetail || 'No se pudo crear el módulo. Verifica los datos e inténtalo nuevamente.');
    } finally {
      setSavingModule(false);
    }
  };

  const handleDeleteModule = async (moduloId, moduloNombre) => {
    const ok = await toast.confirm({
      title: '¿Eliminar módulo formativo?',
      message: `¿Estás seguro de eliminar el módulo "${moduloNombre}" y todas sus unidades asociadas?`,
      confirmText: 'Sí, eliminar',
      type: 'danger'
    });
    if (!ok) return;

    try {
      await apiClient.request(`/api/mod-programas-estudio/modulos/${moduloId}`, {
        method: 'DELETE'
      });
      toast.success(`Módulo "${moduloNombre}" eliminado correctamente`);
      fetchMalla();
    } catch (error) {
      console.error('Error deleting module:', error);
      toast.error(error.message || 'Error al eliminar el módulo');
    }
  };

  const handleOpenAddUnit = (modulo) => {
    setNewUnit({
      nombre: '',
      creditos: 3,
      horas_teoria: 2,
      horas_practica: 2,
      orden: (modulo.unidades?.length || 0) + 1
    });
    setShowAddUnit({ show: true, moduloId: modulo.id, moduloNombre: modulo.nombre });
  };

  const handleAddUnit = async (e) => {
    e.preventDefault();
    if (!showAddUnit.moduloId) return;
    setSavingUnit(true);
    try {
      await apiClient.request(`/api/mod-programas-estudio/modulos/${showAddUnit.moduloId}/unidades`, {
        method: 'POST',
        data: {
          nombre: newUnit.nombre,
          creditos: parseInt(newUnit.creditos) || 0,
          horas_teoria: parseInt(newUnit.horas_teoria) || 0,
          horas_practica: parseInt(newUnit.horas_practica) || 0,
          orden: parseInt(newUnit.orden) || 1
        }
      });
      setShowAddUnit({ show: false, moduloId: null, moduloNombre: '' });
      toast.success('Unidad didáctica guardada exitosamente');
      fetchMalla();
    } catch (error) {
      console.error('Error adding unit:', error);
      toast.error(error.message || 'Error al guardar la unidad didáctica');
    } finally {
      setSavingUnit(false);
    }
  };

  const handleDeleteUnit = async (unidadId, unidadNombre) => {
    const ok = await toast.confirm({
      title: '¿Eliminar unidad didáctica?',
      message: `¿Deseas eliminar la unidad didáctica "${unidadNombre}"?`,
      confirmText: 'Eliminar unidad',
      type: 'danger'
    });
    if (!ok) return;

    try {
      await apiClient.request(`/api/mod-programas-estudio/unidades/${unidadId}`, {
        method: 'DELETE'
      });
      toast.success(`Unidad "${unidadNombre}" eliminada`);
      fetchMalla();
    } catch (error) {
      console.error('Error deleting unit:', error);
      toast.error(error.message || 'Error al eliminar la unidad didáctica');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-slate-500 text-sm font-medium">Cargando estructura de la malla curricular...</p>
      </div>
    );
  }

  const totalCreditos = malla.reduce((acc, m) => 
    acc + (m.unidades || []).reduce((uAcc, u) => uAcc + (Number(u.creditos) || 0), 0), 0
  );

  const totalUnidades = malla.reduce((acc, m) => acc + (m.unidades?.length || 0), 0);

  const cycleSummary = (() => {
    const map = new Map();
    malla.forEach((mod) => {
      const key = String(mod.periodo || 'S/C');
      const existing = map.get(key) || { periodo: key, modules: 0, units: 0, credits: 0 };
      const units = mod.unidades || [];
      existing.modules += 1;
      existing.units += units.length;
      existing.credits += units.reduce((acc, u) => acc + (Number(u.creditos) || 0), 0);
      map.set(key, existing);
    });
    const romanOrder = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
    return Array.from(map.values()).sort((a, b) => {
      const na = romanOrder[a.periodo.toUpperCase()] ?? Number(a.periodo) ?? 99;
      const nb = romanOrder[b.periodo.toUpperCase()] ?? Number(b.periodo) ?? 99;
      return na - nb;
    });
  })();

  const visibleMalla = selectedCycle
    ? malla.filter((m) => String(m.periodo || 'S/C') === String(selectedCycle))
    : malla;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header Estilo Linear */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-line">
        <div className="flex items-center gap-3">
          <button
            className="p-2 rounded-xl text-slate-500 hover:text-slate-text bg-surface hover:bg-slate-light transition-colors border border-line shadow-sm cursor-pointer"
            onClick={onBack}
            aria-label="Volver"
          >
            <ArrowLeft size={18} />
          </button>
          
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-2xl text-slate-text tracking-tight">
                {program?.nombre}
              </h3>
              <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-line px-2 py-0.5 rounded-md uppercase">
                {program?.codigo}
              </span>
            </div>
            
            <p className="text-slate-400 text-xs mt-0.5 flex items-center gap-3">
              <span>{malla.length} Módulos / Ciclos</span>
              <span>•</span>
              <span>{totalUnidades} Unidades Didácticas</span>
              <span>•</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">{totalCreditos} Créditos Acumulados</span>
            </p>
          </div>
        </div>

        <button 
          onClick={openAddModule}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium text-xs shadow-sm hover:shadow transition-all cursor-pointer"
        >
          <Plus size={15} />
          <span>Nuevo Módulo / Ciclo</span>
        </button>
      </div>

      {/* Interactive Cycle Flow Strip */}
      {cycleSummary.length > 0 && (
        <section
          aria-label="Flujo curricular por ciclos"
          className="bg-surface rounded-2xl border border-line p-4 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers size={15} className="text-primary dark:text-sky-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Ruta Curricular Interactiva
              </span>
              <span className="text-[11px] text-slate-400">
                · Selecciona un ciclo para enfocar sus unidades o haz clic en cualquier unidad didáctica
              </span>
            </div>
            {selectedCycle && (
              <button
                type="button"
                onClick={() => setSelectedCycle(null)}
                className="text-xs font-semibold text-primary dark:text-sky-400 hover:underline cursor-pointer"
              >
                Ver todos los ciclos ({malla.length})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCycle(null)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                selectedCycle === null
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-slate-light text-slate-600 dark:text-slate-300 border-line hover:border-primary/50'
              }`}
            >
              Todos ({totalCreditos} CR)
            </button>

            {cycleSummary.map((c, idx) => {
              const isSelected = String(selectedCycle) === String(c.periodo);
              return (
                <div key={c.periodo} className="flex items-center gap-1.5">
                  {idx > 0 && <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />}
                  <button
                    type="button"
                    onClick={() => setSelectedCycle(isSelected ? null : c.periodo)}
                    className={`px-3 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary/10 dark:bg-sky-500/15 border-primary dark:border-sky-400 text-primary dark:text-sky-300 shadow-xs'
                        : 'bg-slate-light/70 border-line hover:border-primary/40 text-slate-text'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">Ciclo {c.periodo}</span>
                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 tabular-data">
                        {c.credits} CR
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 tabular-data">
                      {c.modules} mód · {c.units} UD
                    </p>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Grid of Modules */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visibleMalla.map((modulo) => {
          const modCreditos = (modulo.unidades || []).reduce((acc, u) => acc + (Number(u.creditos) || 0), 0);
          return (
            <div 
              key={modulo.id} 
              className="bg-surface rounded-2xl border border-line shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between h-full"
            >
              <div>
                {/* Module Header */}
                <div className="flex justify-between items-start gap-3 mb-4 pb-3 border-b border-line">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 mb-1.5">
                      Ciclo {modulo.periodo}
                    </span>
                    <h5 className="font-bold text-sm text-slate-900 leading-snug">{modulo.nombre}</h5>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                      {modCreditos} CR
                    </span>
                    <button
                      onClick={() => handleDeleteModule(modulo.id, modulo.nombre)}
                      className="p-1.5 text-slate-300 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                      title="Eliminar módulo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Units List */}
                <div className="space-y-2 mb-4">
                  {(!modulo.unidades || modulo.unidades.length === 0) ? (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl">
                      <p className="text-slate-400 text-xs">Sin unidades didácticas asignadas</p>
                    </div>
                  ) : (
                    modulo.unidades.map(u => (
                      <div
                        key={u.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedUnit({ unit: u, modulo })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedUnit({ unit: u, modulo });
                          }
                        }}
                        className="p-3 bg-slate-light/70 hover:bg-primary/5 dark:hover:bg-sky-500/10 border border-line hover:border-primary/40 rounded-xl text-xs flex justify-between items-center group transition-colors cursor-pointer"
                      >
                        <div className="flex-1 pr-2">
                          <span className="font-semibold text-slate-text block text-xs leading-snug">{u.nombre}</span>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1 tabular-data">
                            <span>T: {u.horas_teoria || 0}h</span>
                            <span>•</span>
                            <span>P: {u.horas_practica || 0}h</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md tabular-data">
                            {u.creditos} CR
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteUnit(u.id, u.nombre);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 rounded transition-opacity cursor-pointer"
                            title="Eliminar unidad"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Add Unit Button */}
              <button
                onClick={() => handleOpenAddUnit(modulo)}
                className="w-full mt-2 py-2 px-3 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus size={14} /> 
                <span>Agregar Unidad Didáctica</span>
              </button>
            </div>
          );
        })}

        {/* Add Module Card */}
        <div 
          onClick={openAddModule}
          className="bg-slate-50/40 hover:bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 hover:border-slate-400 p-8 flex flex-col items-center justify-center transition-all cursor-pointer group min-h-[220px]"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
            <Plus size={20} />
          </div>
          <span className="text-slate-800 text-xs font-bold">Agregar Módulo o Ciclo</span>
          <span className="text-slate-400 text-[11px] mt-0.5">Crea un nuevo ciclo de formación</span>
        </div>
      </div>

      {/* Modal: New Module */}
      {showAddModule && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-md max-h-[calc(100dvh-32px)] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <h6 className="font-bold text-sm text-slate-900">Nuevo Módulo Formativo</h6>
              <button
                onClick={() => setShowAddModule(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddModule} className="p-6 space-y-4 overflow-y-auto">
              {moduleError && (
                <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-[11px] text-red-700 leading-relaxed">{moduleError}</p>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Nombre del Módulo</label>
                <input
                  ref={nameInputRef}
                  type="text"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={newModule.nombre}
                  onChange={e => setNewModule({...newModule, nombre: e.target.value})}
                  placeholder="Ej: Módulo I: Gestión de Soporte y Redes"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Número de Ciclo / Periodo</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={newModule.periodo}
                  onChange={e => setNewModule({...newModule, periodo: parseInt(e.target.value) || 1})}
                  required
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowAddModule(false)}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={savingModule}
                  className="flex-1 py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Crear Módulo
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal: New Unit (UD) */}
      {showAddUnit.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Asignar Unidad Didáctica</span>
                <h6 className="font-bold text-sm text-slate-900">{showAddUnit.moduloNombre}</h6>
              </div>
              <button
                onClick={() => setShowAddUnit({ show: false, moduloId: null, moduloNombre: '' })}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddUnit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Nombre de la Unidad Didáctica</label>
                <input
                  type="text"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={newUnit.nombre}
                  onChange={e => setNewUnit({...newUnit, nombre: e.target.value})}
                  placeholder="Ej: Taller de Programación Web"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Créditos</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    value={newUnit.creditos}
                    onChange={e => setNewUnit({...newUnit, creditos: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Horas Teoría</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    value={newUnit.horas_teoria}
                    onChange={e => setNewUnit({...newUnit, horas_teoria: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Horas Práctica</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    value={newUnit.horas_practica}
                    onChange={e => setNewUnit({...newUnit, horas_practica: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowAddUnit({ show: false, moduloId: null, moduloNombre: '' })}
                  className="flex-1 py-2 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  disabled={savingUnit}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all"
                  disabled={savingUnit}
                >
                  {savingUnit ? 'Guardando...' : 'Guardar Unidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SideDrawer: Inspector de Unidad Didáctica */}
      <SideDrawer
        isOpen={Boolean(selectedUnit)}
        onClose={() => setSelectedUnit(null)}
        title={selectedUnit?.unit?.nombre || 'Unidad Didáctica'}
        subtitle={
          selectedUnit
            ? `Ciclo ${selectedUnit.modulo?.periodo || '-'} · ${selectedUnit.modulo?.nombre || ''}`
            : ''
        }
        size="sm"
      >
        {selectedUnit && (() => {
          const { unit, modulo } = selectedUnit;
          const horasT = Number(unit.horas_teoria) || 0;
          const horasP = Number(unit.horas_practica) || 0;
          const horasTot = horasT + horasP;
          const creditos = Number(unit.creditos) || 0;
          const sharePct = totalCreditos > 0 ? Math.round((creditos / totalCreditos) * 1000) / 10 : 0;
          const currentIdx = cycleSummary.findIndex((c) => String(c.periodo) === String(modulo?.periodo));
          const nextCycle = currentIdx >= 0 && currentIdx + 1 < cycleSummary.length ? cycleSummary[currentIdx + 1] : null;

          return (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-light border border-line text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Créditos</p>
                  <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-data mt-1">
                    {creditos}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-light border border-line text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Horas Totales</p>
                  <p className="text-xl font-extrabold text-slate-text tabular-data mt-1">{horasTot}h</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-light border border-line text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Peso Malla</p>
                  <p className="text-xl font-extrabold text-primary dark:text-sky-400 tabular-data mt-1">
                    {sharePct}%
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-light/70 border border-line space-y-2.5 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-text">
                  <Clock size={14} className="text-primary dark:text-sky-400" />
                  <span>Distribución Semanal / Periodo</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Horas de Teoría</span>
                  <span className="font-mono font-semibold text-slate-text tabular-data">{horasT} h</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Horas de Práctica</span>
                  <span className="font-mono font-semibold text-slate-text tabular-data">{horasP} h</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400 pt-2 border-t border-line">
                  <span>Módulo formativo</span>
                  <span className="font-semibold text-slate-text text-right">{modulo?.nombre}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-line bg-surface space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-text">
                  <Info size={14} className="text-primary dark:text-sky-400" />
                  <span>Progresión en el Plan de Estudios</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Forma parte del <strong>Ciclo {modulo?.periodo}</strong> del programa{' '}
                  <strong>{program?.nombre}</strong>.
                  {nextCycle
                    ? ` Al completar este ciclo (${cycleSummary[currentIdx]?.credits || 0} CR), el estudiante avanza hacia Ciclo ${nextCycle.periodo} (${nextCycle.units} unidades · ${nextCycle.credits} CR).`
                    : ' Pertenece al tramo terminal de la malla curricular.'}
                </p>
              </div>
            </div>
          );
        })()}
      </SideDrawer>
    </div>
  );
}