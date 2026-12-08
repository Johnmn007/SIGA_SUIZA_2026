export function SkeletonLoader({ variant = 'cards', rows = 4 }) {
  if (variant === 'table') {
    return (
      <div className="glass-card p-5 space-y-3" aria-busy="true" aria-label="Cargando datos">
        <div className="h-5 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-11 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="glass-card p-5 space-y-3">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-8 w-20 rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
