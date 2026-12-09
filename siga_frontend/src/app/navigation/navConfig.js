import {
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Eye,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';

export function extractUserRoles(user) {
  if (!user) return ['invitado'];
  if (user.is_superuser) return ['superadmin'];
  let roles = [];
  if (Array.isArray(user.roles)) {
    roles = user.roles.map((r) => (typeof r === 'string' ? r : r.name || r.nombre)).filter(Boolean);
  } else if (user.role) {
    roles = [user.role];
  }
  return roles.length > 0 ? roles.map((r) => String(r).toLowerCase().trim()) : ['invitado'];
}

export const NAV_ITEMS = [
  {
    id: 'dashboard',
    path: '/inicio',
    label: 'Inicio 360°',
    group: 'Inicio',
    icon: LayoutDashboard,
    roles: ['superadmin', 'admin', 'director', 'secretaria_academica', 'secretaria_programa', 'coordinador_programa', 'docente', 'caja_tesoreria', 'admin_admision'],
  },
  {
    id: 'academic',
    path: '/academico',
    label: 'Carreras y Calendario',
    group: 'Gestión Académica',
    icon: GraduationCap,
    roles: ['superadmin', 'admin', 'secretaria_academica', 'director'],
  },
  {
    id: 'students',
    path: '/estudiantes',
    label: 'Registro de Estudiantes',
    group: 'Gestión Académica',
    icon: Users,
    roles: ['superadmin', 'admin', 'secretaria_academica', 'secretaria_programa', 'admin_admision'],
  },
  {
    id: 'enrollment',
    path: '/matricula',
    label: 'Proceso de Matrícula',
    group: 'Gestión Académica',
    icon: ClipboardList,
    roles: ['superadmin', 'admin', 'secretaria_programa'],
  },
  {
    id: 'coordinator_academic',
    path: '/coordinacion',
    label: 'Coordinación de Programa',
    group: 'Gestión Académica',
    icon: ClipboardCheck,
    roles: ['superadmin', 'admin', 'coordinador_programa'],
  },
  {
    id: 'validacion_incorporaciones',
    path: '/validacion-incorporaciones',
    label: 'Validación Secret. Acad. / Dir.',
    group: 'Gestión Académica',
    icon: ShieldCheck,
    roles: ['superadmin', 'admin', 'secretaria_academica', 'director'],
  },
  {
    id: 'tramites',
    path: '/tramites',
    label: 'Trámites y Casuísticas',
    group: 'Gestión Académica',
    icon: ScrollText,
    roles: ['superadmin', 'admin', 'secretaria_academica', 'secretaria_programa', 'director'],
  },
  {
    id: 'evaluation',
    path: '/docente',
    label: 'Panel Docente',
    group: 'Docencia y Evaluación',
    icon: LineChart,
    roles: ['superadmin', 'admin', 'docente'],
  },
  {
    id: 'coordinator_eval',
    path: '/supervision-actas',
    label: 'Supervisión de Actas',
    group: 'Docencia y Evaluación',
    icon: Eye,
    roles: ['superadmin', 'admin', 'coordinador_programa', 'director'],
  },
  {
    id: 'report_card',
    path: '/mi-portal',
    label: 'Portal / Boletín de Notas',
    group: 'Docencia y Evaluación',
    icon: BookOpen,
    roles: ['superadmin', 'admin', 'estudiante'],
  },
  {
    id: 'finanzas',
    path: '/finanzas',
    label: 'Finanzas y Pagos',
    group: 'Finanzas y Gobierno',
    icon: CreditCard,
    roles: ['superadmin', 'admin', 'caja_tesoreria'],
  },
  {
    id: 'admin',
    path: '/admin',
    label: 'Administración TI',
    group: 'Finanzas y Gobierno',
    icon: Settings,
    roles: ['superadmin', 'admin'],
  },
];

export function canSeeNavItem(item, user) {
  if (!user) return false;
  if (user.is_superuser) return true;
  const userRoles = extractUserRoles(user);
  return item.roles.some((r) => userRoles.includes(r));
}

export function getVisibleNavItems(user) {
  return NAV_ITEMS.filter((item) => canSeeNavItem(item, user));
}

export function getDefaultRouteForUser(user) {
  if (!user) return '/login';
  const roles = extractUserRoles(user);
  if (roles.includes('estudiante') && !user.is_superuser) return '/mi-portal';
  return '/inicio';
}

export function getLegacyRoutePath(viewId) {
  const match = NAV_ITEMS.find((i) => i.id === viewId);
  return match ? match.path : '/inicio';
}
