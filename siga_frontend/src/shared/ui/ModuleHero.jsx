import logoSuiza from '../../assets/logo_suiza_n.png';
import techBg from '../../assets/tech-bg.jpg';
import techPattern from '../../assets/tech-bg.svg';

export function ModuleHero({
  eyebrow = 'IESTP Suiza · SIGA',
  eyebrowExtra = null,
  title,
  accent,
  subtitle,
  icon: Icon,
  showLogo = true,
  actions = null,
  children = null,
  className = '',
}) {
  return (
    <header
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071329] via-[#0A2552] to-[#00388F] text-white px-5 py-4 sm:px-6 sm:py-5 shadow-xl shadow-primary/20 border border-blue-400/20 kene-texture ${className}`}
    >
      {/* Capas visuales institucionales normalizadas */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-35 pointer-events-none"
        style={{ backgroundImage: `url(${techBg})` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#071329]/88 via-[#0A2552]/70 to-[#00388F]/45 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-cover bg-right opacity-20 pointer-events-none"
        style={{ backgroundImage: `url(${techPattern})` }}
        aria-hidden="true"
      />
      <div
        className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-28 -right-24 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 flex items-center gap-3.5 sm:gap-4">
          {showLogo ? (
            <img
              src={logoSuiza}
              alt="Logo IESTP Suiza"
              className="hidden sm:block w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_3px_10px_rgba(255,255,255,0.28)] shrink-0"
            />
          ) : Icon ? (
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur-xs items-center justify-center shrink-0">
              <Icon size={22} className="text-sky-200" />
            </span>
          ) : null}

          <div className="min-w-0">
            <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-200 mb-1.5">
              {Icon && <Icon size={12} className="text-sky-300 shrink-0" />}
              <span>{eyebrow}</span>
              {eyebrowExtra}
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight leading-tight text-white">
              {title} {accent && <span className="text-sky-300">{accent}</span>}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-blue-100/85 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>

      {children && (
        <div className="relative z-10 mt-5 pt-5 border-t border-white/15">
          {children}
        </div>
      )}
    </header>
  );
}
