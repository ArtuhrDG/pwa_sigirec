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
