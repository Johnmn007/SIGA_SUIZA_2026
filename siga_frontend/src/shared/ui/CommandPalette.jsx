import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../../app/providers/ThemeProvider';

export function CommandPalette({ isOpen, onClose, navItems = [], onSelectPath }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const actions = useMemo(() => {
    const base = navItems.map((item) => ({
      id: item.path,
      label: item.label,
      group: item.group || 'Módulos',
      Icon: item.icon,
      run: () => {
        onSelectPath?.(item.path);
        onClose?.();
      },
    }));
    base.push({
      id: '__toggle_theme__',
      label: resolvedTheme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro',
      group: 'Preferencias',
      Icon: resolvedTheme === 'dark' ? Sun : Moon,
      run: () => {
        toggleTheme();
        onClose?.();
      },
    });
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [navItems, query, resolvedTheme, toggleTheme, onSelectPath, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos rápidos"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-surface text-slate-text border border-line shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
          <Search size={18} className="text-primary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir a un módulo, vista o cambiar tema (Esc para cerrar)..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar paleta"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {actions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No se encontraron destinos para &ldquo;{query}&rdquo;.
            </p>
          ) : (
            actions.map((act) => {
              const Icon = act.Icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={act.run}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm hover:bg-primary-soft/60 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {Icon && (
                      <span className="w-8 h-8 rounded-lg bg-slate-light border border-line flex items-center justify-center text-primary shrink-0">
                        <Icon size={16} />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{act.label}</p>
                      <p className="text-[11px] text-slate-400">{act.group}</p>
                    </div>
                  </div>
                  <ArrowRight
                    size={15}
                    className="text-slate-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
