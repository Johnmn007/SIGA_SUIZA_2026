const ICON_TONES = {
  primary: 'bg-blue-50 text-[#0044B2] border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/30',
  success: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
  warning: 'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
  danger: 'bg-red-50 text-red-600 border-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30',
  info: 'bg-violet-50 text-violet-600 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/30',
};

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  onClick,
  actionLabel,
  className = '',
}) {
  const interactive = typeof onClick === 'function';
  const Tag = interactive ? 'button' : 'div';
  return (
    <Tag
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`bento-card text-left w-full flex items-start justify-between gap-4 ${
        interactive ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 tabular-data">
          {value}
        </p>
        {hint && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug">
            {hint}
          </p>
        )}
        {actionLabel && (
          <span className="mt-2 inline-flex items-center text-xs font-bold text-primary">
            {actionLabel} →
          </span>
        )}
      </div>
      {Icon && (
        <span
          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
            ICON_TONES[tone] || ICON_TONES.primary
          }`}
        >
          <Icon size={18} />
        </span>
      )}
    </Tag>
  );
}
