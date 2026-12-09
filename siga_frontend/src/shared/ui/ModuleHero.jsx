import logoSuiza from '../../assets/logo_suiza_n.png';

export function ModuleHero({
  eyebrow = 'IESTP Suiza · SIGA',
  title,
  accent,
  subtitle,
  icon: Icon,
  showLogo = false,
  actions = null,
  className = '',
}) {
  return (
    <header
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#002D7A] via-[#003E9E] to-[#0284C7] text-white px-5 py-4 sm:px-6 sm:py-5 shadow-md kene-texture ${className}`}
    >
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="min-w-0 flex items-start gap-3.5">
          {showLogo ? (
            <span className="hidden sm:flex w-16 h-16 rounded-full bg-white p-1 border-2 border-white/60 shadow-md items-center justify-center shrink-0">
              <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-full h-full object-contain" />
            </span>
          ) : Icon ? (
            <span className="hidden sm:flex w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur-xs items-center justify-center shrink-0">
              <Icon size={20} className="text-sky-200" />
            </span>
          ) : null}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200/90">
              {eyebrow}
            </p>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
              {title} {accent && <span className="text-sky-300">{accent}</span>}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
