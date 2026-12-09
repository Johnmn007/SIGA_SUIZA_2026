import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  GraduationCap,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../core/auth/useAuth';
import { wsClient } from '../../core/api/client';
import { SIGAAIAssistant } from '../../core/ai/SIGAAIAssistant';
import { useTheme } from '../providers/ThemeProvider';
import { extractUserRoles, getVisibleNavItems } from '../navigation/navConfig';
import { CommandPalette } from '../../shared/ui';
import logoSuiza from '../../assets/logo_suiza_n.png';

export function AppShell({ children, currentView, onNavigate }) {
  const { user, logout, openPasswordModal } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [wsStatus, setWsStatus] = useState(wsClient.connected ? 'connected' : 'disconnected');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('siga_sidebar_collapsed') === 'true';
    } catch (_) {
      return false;
    }
  });

  const profileMenuRef = useRef(null);
  const sidebarRef = useRef(null);
  const notificationSeqRef = useRef(0);

  const userRoles = extractUserRoles(user);
  const isEstudianteOnly = userRoles.includes('estudiante') && !user?.is_superuser && userRoles.length === 1;
  const visibleNavItems = useMemo(() => getVisibleNavItems(user), [user]);

  const groupedNav = useMemo(() => {
    const groups = new Map();
    visibleNavItems.forEach((item) => {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    });
    return Array.from(groups.entries());
  }, [visibleNavItems]);

  const activeNavItem = useMemo(() => {
    return (
      visibleNavItems.find((item) => location.pathname.startsWith(item.path)) ||
      visibleNavItems.find((item) => item.id === currentView) ||
      visibleNavItems[0]
    );
  }, [visibleNavItems, location.pathname, currentView]);

  const handleSelectNav = (itemOrPath) => {
    const targetItem =
      typeof itemOrPath === 'string'
        ? visibleNavItems.find((i) => i.path === itemOrPath)
        : itemOrPath;
    const targetPath = typeof itemOrPath === 'string' ? itemOrPath : itemOrPath.path;
    if (onNavigate && targetItem) onNavigate(targetItem.id);
    navigate(targetPath);
    setIsMobileNavOpen(false);
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('siga_sidebar_collapsed', String(next));
      } catch (_) {}
      return next;
    });
  };

  // Atajo global Ctrl+K / Cmd+K para Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setIsMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    wsClient.connect();
    const unsubConnect = wsClient.on('connected', () => setWsStatus('connected'));
    const unsubDisconnect = wsClient.on('disconnected', () => setWsStatus('disconnected'));
    const unsubMessage = wsClient.on('message', (data) => {
      setNotifications((prev) => [...prev, { id: ++notificationSeqRef.current, text: data }]);
      setTimeout(() => {
        setNotifications((prev) => prev.slice(1));
      }, 5000);
    });
    return () => {
      unsubConnect();
      unsubDisconnect();
      unsubMessage();
    };
  }, []);

  // Sincroniza --sidebar-height para vistas con tablas de altura fija (StudentMaster)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia('(min-width: 1024px)');
    const isStudents = location.pathname.startsWith('/estudiantes') || currentView === 'students';
    const apply = () => {
      const el = sidebarRef.current;
      if (!el || !mql.matches || !isStudents) {
        document.documentElement.style.removeProperty('--sidebar-height');
        return;
      }
      document.documentElement.style.setProperty('--sidebar-height', `${el.offsetHeight}px`);
    };
    apply();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(apply) : null;
    if (ro && sidebarRef.current) ro.observe(sidebarRef.current);
    mql.addEventListener('change', apply);
    return () => {
      ro?.disconnect();
      mql.removeEventListener('change', apply);
    };
  }, [location.pathname, currentView, sidebarCollapsed]);

  const studentPortalTab = new URLSearchParams(location.search).get('tab') || 'resumen';

  return (
    <div className="min-h-screen bg-background text-slate-text relative flex flex-col">
      {/* Notificaciones WebSocket */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 no-print">
        {notifications.map((notif) => (
          <div
            key={notif.id}
            className="bg-surface border-l-4 border-primary shadow-xl p-4 rounded-r-xl max-w-sm animate-fade-in border border-line"
          >
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-full bg-primary-soft text-primary flex items-center justify-center flex-shrink-0">
                <Bell size={16} />
              </span>
              <div>
                <h4 className="text-sm font-bold">Sistema</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{notif.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Topbar Institucional */}
      <nav className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {!isEstudianteOnly && (
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-line bg-slate-light text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Abrir menú de navegación"
              >
                <Menu size={18} />
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelectNav(isEstudianteOnly ? '/mi-portal' : '/inicio')}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-full bg-white border border-line p-0.5 flex items-center justify-center shadow-xs shrink-0">
                <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-full h-full object-contain" />
              </span>
              <span className="leading-tight min-w-0">
                <span className="block text-sm font-extrabold tracking-tight">
                  IESTP <span className="text-primary">Suiza</span>
                </span>
                <span className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest truncate">
                  {activeNavItem ? activeNavItem.label : 'SIGA 360°'}
                </span>
              </span>
            </button>
          </div>

          {/* Buscador rápido Ctrl+K en escritorio */}
          {!isEstudianteOnly && (
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              className="hidden md:flex items-center justify-between gap-4 w-72 lg:w-80 px-3.5 py-2 rounded-xl border border-line bg-slate-light/80 hover:border-primary/40 text-xs text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search size={14} className="text-primary" />
                <span>Ir rápido a un módulo...</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line font-mono text-[10px] font-bold">
                Ctrl K
              </kbd>
            </button>
          )}

          {/* Controles derechos */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-light border border-line text-[10px] font-semibold text-slate-600 dark:text-slate-300"
              title={wsStatus === 'connected' ? 'Canal en tiempo real activo' : 'Operación HTTP estándar'}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  wsStatus === 'connected'
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse'
                    : 'bg-amber-400'
                }`}
              />
              <span>{wsStatus === 'connected' ? 'Tiempo real' : 'Modo estándar'}</span>
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
              title={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 rounded-xl border border-line bg-slate-light text-slate-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-line bg-slate-light/70 hover:border-primary/40 transition-all cursor-pointer"
                aria-expanded={isProfileMenuOpen}
                aria-haspopup="true"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0044B2] to-[#0284C7] text-white flex items-center justify-center font-bold text-xs">
                  {user?.full_name ? user.full_name.slice(0, 2).toUpperCase() : <User size={14} />}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold truncate max-w-[130px] leading-tight">
                    {user?.full_name || 'Usuario'}
                  </div>
                  <div className="text-[10px] font-semibold text-primary uppercase tracking-wider leading-none mt-0.5">
                    {user?.is_superuser ? 'Superadmin' : userRoles[0]}
                  </div>
                </div>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 transition-transform ${isProfileMenuOpen ? 'rotate-180 text-primary' : ''}`}
                />
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-surface border border-line shadow-2xl z-50 overflow-hidden animate-fade-in">
                  <div className="p-4 bg-slate-light/70 border-b border-line">
                    <p className="text-xs font-bold truncate">{user?.full_name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-primary-soft text-primary font-bold text-[10px] uppercase tracking-wider">
                      {user?.is_superuser ? 'Superadmin' : userRoles.join(' / ')}
                    </span>
                  </div>
                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        openPasswordModal();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-primary-soft/60 transition-colors cursor-pointer"
                    >
                      <KeyRound size={15} className="text-primary" />
                      <span>Cambiar Contraseña</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors cursor-pointer"
                    >
                      <LogOut size={15} />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Contenedor Principal: Sidebar Desktop + Área de Trabajo */}
      <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-5 py-4 flex flex-col lg:flex-row gap-5">
        {!isEstudianteOnly && (
          <aside
            ref={sidebarRef}
            data-sidebar
            className={`hidden lg:flex flex-col shrink-0 transition-all duration-200 no-print ${
              sidebarCollapsed ? 'w-[72px]' : 'w-64'
            }`}
          >
            <div className="glass-card p-3 sticky top-18 flex flex-col gap-3">
              <div className="flex items-center justify-between px-2 pt-1">
                {!sidebarCollapsed && (
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Navegación
                  </span>
                )}
                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                  title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-light transition-colors cursor-pointer ml-auto"
                >
                  {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
              </div>

              <div className="space-y-4">
                {groupedNav.map(([groupName, items]) => (
                  <div key={groupName} className="space-y-1">
                    {!sidebarCollapsed && (
                      <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {groupName}
                      </p>
                    )}
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = activeNavItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectNav(item)}
                          title={sidebarCollapsed ? item.label : undefined}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                            sidebarCollapsed ? 'justify-center' : 'text-left'
                          } ${
                            active
                              ? 'bg-gradient-to-r from-[#0044B2] to-[#002D7A] text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-light hover:text-primary'
                          }`}
                        >
                          <Icon size={17} className="shrink-0" />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}

        <main className={`flex-1 min-w-0 ${isEstudianteOnly ? 'pb-20 lg:pb-6' : ''}`}>
          {children}
        </main>
      </div>

      {/* Drawer móvil de navegación para personal/docente */}
      {isMobileNavOpen && !isEstudianteOnly && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/60 backdrop-blur-xs no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsMobileNavOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] h-full bg-surface border-r border-line p-4 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-line">
              <span className="flex items-center gap-2.5 font-bold text-sm">
                <img src={logoSuiza} alt="Logo IESTP Suiza" className="w-8 h-8 rounded-full bg-white p-0.5 object-contain border border-line" />
                <span>Menú SIGA</span>
              </span>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                aria-label="Cerrar menú"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              {groupedNav.map(([groupName, items]) => (
                <div key={groupName} className="space-y-1">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {groupName}
                  </p>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeNavItem?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNav(item)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-[#0044B2] to-[#002D7A] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-light'
                        }`}
                      >
                        <Icon size={18} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Tab Bar fijo en smartphones/tablets para el rol Estudiante */}
      {isEstudianteOnly && (
        <nav
          aria-label="Navegación móvil del estudiante"
          className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-line bg-surface/95 backdrop-blur-md px-2 py-1.5 flex items-center justify-around no-print"
        >
          {[
            { tab: 'resumen', label: 'Resumen', Icon: Home },
            { tab: 'boletin', label: 'Boletín', Icon: BookOpen },
            { tab: 'pagos', label: 'Pagos QR', Icon: CreditCard },
            { tab: 'ficha', label: 'Mi Ficha', Icon: User },
          ].map(({ tab, label, Icon }) => {
            const active = studentPortalTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => navigate(`/mi-portal?tab=${tab}`)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[68px] min-h-[44px] px-2 py-1 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors ${
                  active ? 'text-primary bg-primary-soft/60' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        navItems={visibleNavItems}
        onSelectPath={(path) => handleSelectNav(path)}
      />

      <SIGAAIAssistant />
    </div>
  );
}
