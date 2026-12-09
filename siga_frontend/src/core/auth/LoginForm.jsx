import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useTheme } from '../../app/providers/ThemeProvider';
import { getDefaultRouteForUser } from '../../app/navigation/navConfig';
import logoSuiza from '../../assets/logo_suiza_n.png';
import {
  GraduationCap,
  Users,
  Workflow,
  MonitorSmartphone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';

export function LoginForm() {
  const { login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(form.email.trim().toLowerCase(), form.password.trim());
    if (!result.success) {
      setError(result.error);
    } else if (result.user) {
      navigate(getDefaultRouteForUser(result.user), { replace: true });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-5">
      <div className="glass-panel overflow-hidden max-w-4xl w-full flex flex-col lg:flex-row shadow-2xl">
        {/* Panel de Identidad IESTP Suiza + Geometría Kené */}
        <div className="relative lg:w-5/12 flex flex-col justify-between p-6 sm:p-8 lg:p-9 text-white bg-gradient-to-br from-[#001F58] via-[#003388] to-[#0284C7] kene-texture overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5 lg:mb-6">
              <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white p-1 border-2 border-white/60 shadow-md flex items-center justify-center shrink-0">
                <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-full h-full object-contain" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-sky-200/90 font-bold">
                  Pucallpa · Ucayali
                </p>
                <h1 className="text-xl lg:text-2xl font-extrabold tracking-tight leading-tight">
                  IESTP Suiza
                </h1>
              </div>
            </div>

            <h2 className="text-base lg:text-xl font-bold mb-2 leading-snug">
              Ecosistema Académico 360°
            </h2>
            <p className="text-blue-100/90 text-xs sm:text-sm leading-relaxed mb-6 lg:mb-8">
              Gestión curricular MINEDU, flujos interactivos de matrícula, control de actas, caja QR y portal estudiantil móvil.
            </p>

            <div className="hidden lg:space-y-3 lg:block">
              {[
                { icon: Workflow, label: 'Flujos Visuales Interactivos de Matrícula y Malla' },
                { icon: Users, label: 'Gestión Académica, Docente y Tesorería QR' },
                { icon: MonitorSmartphone, label: 'Experiencia Dual: Escritorio Pro y Móvil Estudiantil' },
              ].map((feature) => {
                const FeatureIcon = feature.icon;
                return (
                  <div
                    key={feature.label}
                    className="flex items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-xs border border-white/15"
                  >
                    <FeatureIcon className="w-4 h-4 text-sky-200 shrink-0" />
                    <span className="font-medium text-xs leading-snug">{feature.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="relative z-10 hidden lg:block mt-8 text-[11px] text-blue-100/75 font-medium">
            SIGA · Sistema Integrado de Gestión Académica · v2.0
          </p>
        </div>

        {/* Panel de Acceso */}
        <div className="w-full lg:w-7/12 p-6 sm:p-8 lg:p-10 bg-surface text-slate-text relative">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="absolute top-4 right-4 p-2 rounded-lg border border-line bg-slate-light text-slate-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <div className="mb-6 max-w-md mx-auto">
            <div className="flex items-center gap-3.5 mb-3">
              <div className="w-14 h-14 rounded-full bg-white p-1 border border-line shadow-sm flex items-center justify-center shrink-0">
                <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-[11px] font-bold mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Acceso Institucional
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                  Iniciar Sesión
                </h2>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Ingresa con tu correo institucional y contraseña.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-5">
            <div>
              <label htmlFor="email" className="label">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                <input
                  type="email"
                  className="input-field pl-10"
                  id="email"
                  placeholder="usuario@siga.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pl-10 pr-11"
                  id="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors p-1 rounded-lg cursor-pointer"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 p-3.5 rounded-xl text-sm border border-red-200 dark:border-red-400/30 flex items-start gap-2.5 animate-fade-in">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary w-full mt-2 flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <span>Ingresar al Sistema</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-8 max-w-md mx-auto">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ¿Olvidaste tu acceso o eres nuevo ingresante?{' '}
              <span className="font-semibold text-primary">
                Solicita habilitación en Secretaría o Soporte TI.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
