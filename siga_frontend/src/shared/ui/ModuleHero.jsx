export function ModuleHero({
  eyebrow = 'IESTP Suiza · SIGA',
  title,
  accent,
  subtitle,
  icon: Icon,
  actions = null,
  className = '',
}) {
  return (
    <header
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#002D7A] via-[#003E9E] to-[#0284C7] text-white px-6 py-6 sm:px-8 sm:py-7 shadow-lg kene-texture ${className}`}
    >
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 flex items-start gap-4">
          {Icon && (
            <span className="hidden sm:flex w-12 h-12 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xs items-center justify-center shrink-0">
              <Icon size={24} className="text-sky-200" />
            </span>
          )}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-200/90">
              {eyebrow}
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {title} {accent && <span className="text-sky-300">{accent}</span>}
            </h2>
            {subtitle && (
              <p className="mt-1.5 text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
