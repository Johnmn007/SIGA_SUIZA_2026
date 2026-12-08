import { GraduationCap } from 'lucide-react';

export function EmptyState({
  icon: Icon = GraduationCap,
  title = 'Sin registros disponibles',
  description = 'Aún no hay información para mostrar en esta vista.',
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`glass-card kene-texture overflow-hidden px-6 py-12 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mb-4 border border-blue-200/60 dark:border-blue-400/20">
          <Icon size={26} />
        </div>
        <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h4>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="mt-5 btn-primary text-xs px-5 py-2.5"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
