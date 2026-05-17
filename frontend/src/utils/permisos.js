const GRUPOS = [
  {
    id: 'tablero',
    label: 'Tablero de Control',
    roles: ['comunero', 'directivo', 'administrador'],
    modulos: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'home', roles: ['comunero', 'directivo', 'administrador'] },
      { id: 'mis-cuentas', label: 'Mis Finanzas', path: '/mis-cuentas', icon: 'home', roles: ['comunero', 'directivo'] },
    ],
  },
  {
    id: 'gestion-comuneros',
    label: 'Gestión de Comuneros',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'comuneros', label: 'Comuneros', path: '/comuneros', icon: 'usuarios', roles: ['directivo', 'administrador'] },
    ],
  },
  {
    id: 'gestion-aportes',
    label: 'Gestión de Aportes',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'motivos-aporte', label: 'Motivos de Aporte', path: '/motivos-aporte', icon: 'home', roles: ['directivo', 'administrador'] },
      { id: 'cobro-aportes', label: 'Cobro de Aportes', path: '/cobro-aportes', icon: 'home', roles: ['directivo', 'administrador'] },
      { id: 'consolidar-aportes', label: 'Consolidación de Aportes', path: '/consolidar-aportes', icon: 'home', roles: ['directivo', 'administrador'] },
    ],
  },
  {
    id: 'gestion-deudas',
    label: 'Gestión de Deudas',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'deudas', label: 'Deudas', path: '/deudas', icon: 'home', roles: ['directivo', 'administrador'] },
      { id: 'consolidar-deudas', label: 'Consolidar Deudas', path: '/consolidar-deudas', icon: 'home', roles: ['directivo', 'administrador'] },
    ],
  },
  {
    id: 'ingresos-gastos',
    label: 'Ingresos y Gastos',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'movimientos', label: 'Movimientos', path: '/movimientos', icon: 'home', roles: ['directivo', 'administrador'] },
    ],
  },
  {
    id: 'directiva',
    label: 'Gestión de Directiva',
    roles: ['administrador', 'directivo'],
    modulos: [
      { id: 'directiva', label: 'Directiva', path: '/directiva', icon: 'home', roles: ['administrador', 'directivo'] },
    ],
  },
];

function tieneAcceso(rolesUsuario, rolesRequeridos) {
  if (!rolesUsuario || !Array.isArray(rolesUsuario)) return false;
  const nombresRoles = rolesUsuario.map((r) => (typeof r === 'string' ? r.toLowerCase() : (r.nombre_rol || '').toLowerCase()));
  return rolesRequeridos.some((rol) => nombresRoles.includes(rol.toLowerCase()));
}

export function obtenerGruposAccesibles(rolesUsuario) {
  return GRUPOS
    .filter((grupo) => tieneAcceso(rolesUsuario, grupo.roles))
    .map((grupo) => ({
      ...grupo,
      modulos: grupo.modulos.filter((mod) => tieneAcceso(rolesUsuario, mod.roles)),
    }))
    .filter((grupo) => grupo.modulos.length > 0);
}
