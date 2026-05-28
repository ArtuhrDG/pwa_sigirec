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
    cargos: ['presidente'],
    modulos: [
      { id: 'comuneros', label: 'Comuneros', path: '/comuneros', icon: 'usuarios', roles: ['directivo', 'administrador'], cargos: ['presidente'] },
    ],
  },
  {
    id: 'gestion-aportes',
    label: 'Gestión de Aportes',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'motivos-aporte', label: 'Motivos de Aporte', path: '/motivos-aporte', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['presidente'] },
      { id: 'cobro-aportes', label: 'Cobro de Aportes', path: '/cobro-aportes', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['vocal'] },
      { id: 'consolidar-aportes', label: 'Consolidación de Aportes', path: '/consolidar-aportes', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['tesorero'] },
    ],
  },
  {
    id: 'gestion-deudas',
    label: 'Gestión de Deudas',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'deudas', label: 'Deudas', path: '/deudas', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['vocal', 'secretario'] },
      { id: 'consolidar-deudas', label: 'Consolidar Deudas', path: '/consolidar-deudas', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['tesorero'] },
    ],
  },
  {
    id: 'gestion-multas',
    label: 'Gestión de Multas',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'multas', label: 'Multas', path: '/multas', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['vocal', 'secretario'] },
      { id: 'consolidar-multas', label: 'Consolidar Multas', path: '/consolidar-multas', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['tesorero'] },
    ],
  },
  {
    id: 'ingresos-gastos',
    label: 'Ingresos y Gastos',
    roles: ['directivo', 'administrador'],
    modulos: [
      { id: 'movimientos', label: 'Movimientos', path: '/movimientos', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['tesorero'] },
      { id: 'consolidacion', label: 'Consolidar Ingresos', path: '/consolidacion', icon: 'home', roles: ['directivo', 'administrador'], cargos: ['tesorero'] },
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

function esAdministrador(rolesUsuario) {
  if (!rolesUsuario || !Array.isArray(rolesUsuario)) return false;
  return rolesUsuario.some((r) => (typeof r === 'string' ? r.toLowerCase() : (r.nombre_rol || '').toLowerCase()) === 'administrador');
}

function tieneCargoAcceso(rolesUsuario, cargoUsuario, cargosRequeridos) {
  if (!cargosRequeridos || cargosRequeridos.length === 0) return true;
  if (esAdministrador(rolesUsuario)) return true;
  if (!cargoUsuario) return false;
  return cargosRequeridos.includes(cargoUsuario.toLowerCase());
}

export function obtenerGruposAccesibles(rolesUsuario, cargoUsuario) {
  if (esAdministrador(rolesUsuario)) return GRUPOS;

  return GRUPOS
    .filter((grupo) => {
      if (!tieneAcceso(rolesUsuario, grupo.roles)) return false;
      if (grupo.cargos && !tieneCargoAcceso(rolesUsuario, cargoUsuario, grupo.cargos)) return false;
      return true;
    })
    .map((grupo) => ({
      ...grupo,
      modulos: grupo.modulos.filter((mod) => {
        if (!tieneAcceso(rolesUsuario, mod.roles)) return false;
        if (mod.cargos && !tieneCargoAcceso(rolesUsuario, cargoUsuario, mod.cargos)) return false;
        return true;
      }),
    }))
    .filter((grupo) => grupo.modulos.length > 0);
}
