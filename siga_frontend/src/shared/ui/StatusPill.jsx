const TONE_CLASSES = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/30',
  warning: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
  danger: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/30',
  info: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/30',
  primary: 'bg-blue-50 text-[#0044B2] border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/30',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const DOT_CLASSES = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-violet-500',
  primary: 'bg-[#0044B2] dark:bg-blue-400',
  neutral: 'bg-slate-400',
};

export function StatusPill({ tone = 'neutral', icon: Icon = null, dot = false, pulse = false, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold tracking-wide uppercase whitespace-nowrap ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {Icon ? (
        <Icon size={12} className="shrink-0" />
      ) : dot ? (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone] || DOT_CLASSES.neutral} ${
            pulse ? 'animate-pulse' : ''
          }`}
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
