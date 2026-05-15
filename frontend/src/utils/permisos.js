const MODULOS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: 'home',
    roles: ['comunero', 'presidente', 'tesorero', 'vocal', 'secretario', 'administrador'],
  },
  {
    id: 'comuneros',
    label: 'Comuneros',
    path: '/comuneros',
    icon: 'usuarios',
    roles: ['presidente', 'administrador'],
  },
  {
    id: 'motivos-aporte',
    label: 'Motivos de Aporte',
    path: '/motivos-aporte',
    icon: 'home',
    roles: ['presidente', 'administrador'],
  },
  {
    id: 'cobro-aportes',
    label: 'Cobro de Aportes',
    path: '/cobro-aportes',
    icon: 'home',
    roles: ['vocal', 'administrador'],
  },
  {
    id: 'consolidar-aportes',
    label: 'Consolidar Aportes',
    path: '/consolidar-aportes',
    icon: 'home',
    roles: ['tesorero', 'administrador'],
  },
  {
    id: 'deudas',
    label: 'Deudas',
    path: '/deudas',
    icon: 'home',
    roles: ['vocal', 'secretario', 'administrador', 'presidente'],
  },
  {
    id: 'consolidar-deudas',
    label: 'Consolidar Deudas',
    path: '/consolidar-deudas',
    icon: 'home',
    roles: ['tesorero', 'administrador'],
  },
  {
    id: 'movimientos',
    label: 'Ingresos y Gastos',
    path: '/movimientos',
    icon: 'home',
    roles: ['tesorero', 'administrador', 'presidente'],
  },
  {
    id: 'directiva',
    label: 'Directiva',
    path: '/directiva',
    icon: 'home',
    roles: ['administrador', 'presidente'],
  },
  {
    id: 'mis-cuentas',
    label: 'Mis Finanzas',
    path: '/mis-cuentas',
    icon: 'home',
    roles: ['comunero', 'presidente', 'tesorero', 'vocal', 'secretario'],
  },
  {
    id: 'notificaciones',
    label: 'Notificaciones',
    path: '/notificaciones',
    icon: 'home',
    roles: ['comunero', 'presidente', 'tesorero', 'vocal', 'secretario', 'administrador'],
  },
  {
    id: 'perfil',
    label: 'Mi Perfil',
    path: '/perfil',
    icon: 'perfil',
    roles: ['comunero', 'presidente', 'tesorero', 'vocal', 'secretario', 'administrador'],
  },
];

export function obtenerModulosAccesibles(rolesUsuario) {
  if (!rolesUsuario || !Array.isArray(rolesUsuario)) return [];

  const nombresRoles = rolesUsuario.map((r) => (typeof r === 'string' ? r.toLowerCase() : (r.nombre_rol || '').toLowerCase()));

  return MODULOS.filter((modulo) =>
    modulo.roles.some((rol) => nombresRoles.includes(rol.toLowerCase()))
  );
}
