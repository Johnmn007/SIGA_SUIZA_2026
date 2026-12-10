import { useEffect, useRef, useState } from 'react';
import logoSuiza from '../../assets/logo_suiza_n.png';
import techBg from '../../assets/tech-bg.jpg';
import techPattern from '../../assets/tech-bg.svg';

export function SplashScreen({ onFinish, duration = 2000 }) {
  const [leaving, setLeaving] = useState(false);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const fadeAt = Math.max(duration - 450, 0);
    const fadeTimer = setTimeout(() => setLeaving(true), fadeAt);
    const doneTimer = setTimeout(() => onFinishRef.current?.(), duration);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [duration]);

  return (
    <div
      className={`fixed inset-0 z-[300] overflow-hidden bg-gradient-to-br from-[#071329] via-[#0A2552] to-[#00388F] text-white flex items-center justify-center px-6 transition-opacity duration-500 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Iniciando SIGA - Sistema Integrado de Gestión Académica"
    >
      {/* Capas visuales institucionales (misma identidad que ModuleHero) */}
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
      <div className="absolute inset-0 kene-texture pointer-events-none" aria-hidden="true" />
      <div
        className="absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full bg-blue-500/25 blur-3xl pointer-events-none animate-pulse-subtle"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-40 -right-32 w-[32rem] h-[32rem] rounded-full bg-cyan-400/20 blur-3xl pointer-events-none animate-pulse-subtle"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center text-center animate-fade-in-up">
        {/* Emblema institucional con halos en movimiento */}
        <div className="relative mb-8">
          <span className="absolute inset-0 rounded-[2rem] border border-sky-300/30 splash-ring" aria-hidden="true" />
          <span className="absolute inset-0 rounded-[2rem] border border-sky-200/20 splash-ring-delayed" aria-hidden="true" />
          <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center rounded-[2rem] border border-white/20 bg-white/[0.08] shadow-2xl shadow-black/40 backdrop-blur-md">
            <img
              src={logoSuiza}
              alt="Logo IESTP Suiza"
              className="h-28 w-28 sm:h-32 sm:w-32 object-contain drop-shadow-[0_6px_20px_rgba(255,255,255,0.35)] splash-logo"
            />
          </div>
        </div>

        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-200 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-300 animate-pulse" />
          Pucallpa · Ucayali
        </span>

        <h1 className="mb-3 text-4xl font-extrabold leading-none tracking-tight text-white sm:text-5xl">
          IESTP <span className="text-sky-300">SUIZA</span>
        </h1>

        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-sky-300/70" />
          <span className="text-[11px] font-black uppercase tracking-[0.3em] text-sky-100/90">SIGA</span>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-sky-300/70" />
        </div>

        <p className="mb-10 text-sm font-semibold leading-snug text-blue-100/90 sm:text-base">
          Sistema Integrado de Gestión Académica
        </p>

        <div className="w-full max-w-xs">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-200/90">
            <span className="inline-flex items-center gap-2">
              <span className="splash-loading-dot" aria-hidden="true" />
              Iniciando sistema
            </span>
            <span className="tabular-data">v2.0</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="splash-progress h-full rounded-full bg-gradient-to-r from-sky-300 via-sky-200 to-white" />
          </div>
        </div>
      </div>

      <p className="absolute inset-x-0 bottom-6 px-6 text-center text-[10px] font-medium tracking-wider text-blue-100/60">
        Instituto de Educación Superior Tecnológico Público · IESTP Suiza
      </p>
    </div>
  );
}
