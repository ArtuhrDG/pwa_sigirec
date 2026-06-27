import { useState, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useAuthStore from '../context/authStore';
import { obtenerGruposAccesibles } from '../utils/permisos';
import {
  IconoHome, IconoUsuario, IconoMenu, IconoSalir, IconoCerrar, IconoChevron,
  IconoGrafico, IconoWallet, IconoComunidad, IconoMotivo, IconoCobroAporte,
  IconoMulta, IconoMovimiento, IconoConsolidar, IconoAdminDir, IconoConfig, IconoDatos,
} from '../utils/iconos';

const iconos = {
  home: IconoHome,
  usuarios: IconoUsuario,
  grafico: IconoGrafico,
  wallet: IconoWallet,
  comunidad: IconoComunidad,
  motivo: IconoMotivo,
  cobro: IconoCobroAporte,
  multa: IconoMulta,
  movimiento: IconoMovimiento,
  consolidar: IconoConsolidar,
  admindir: IconoAdminDir,
  config: IconoConfig,
  datos: IconoDatos,
};

const generarRolLabel = (roles, cargo) => {
  if (!roles || !Array.isArray(roles)) return 'Usuario';
  const rolesNorm = roles.map((r) => (typeof r === 'string' ? r.toLowerCase() : (r.nombre_rol || '').toLowerCase()));
  if (rolesNorm.includes('administrador')) return 'Administrador';
  if (rolesNorm.includes('directivo')) {
    const labelCargo = cargo ? cargo.charAt(0).toUpperCase() + cargo.slice(1) : '';
    return labelCargo ? `Directivo — ${labelCargo}` : 'Directivo';
  }
  if (rolesNorm.includes('comunero')) return 'Comunero';
  return 'Usuario';
};

export default function Sidebar({ onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const [gruposExpandidos, setGruposExpandidos] = useState({});
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');
  const location = useLocation();
  const usuario = useAuthStore((s) => s.usuario);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', next);
      return next;
    });
  };

  const grupos = usuario ? obtenerGruposAccesibles(usuario.roles, usuario.cargo) : [];

  const toggleGrupo = (id) => {
    setGruposExpandidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isActive = (path) => location.pathname === path;

  const grupoContieneRutaActiva = (grupo) => grupo.modulos.some((m) => isActive(m.path));

  // Auto-expandir grupos que contienen la ruta activa (solo al primer render)
  const gruposConRutaActiva = useMemo(() => {
    const activos = {};
    grupos.forEach((g) => {
      if (grupoContieneRutaActiva(g)) activos[g.id] = true;
    });
    return activos;
  }, [location.pathname]);

  const gruposFinales = { ...gruposConRutaActiva, ...gruposExpandidos };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 bg-purple-700 text-white p-2.5 rounded-lg shadow-lg min-h-[44px] min-w-[44px]"
        aria-label="Abrir menú"
      >
        <IconoMenu size={24} />
      </button>

      {isOpen && <div className="lg:hidden fixed inset-0 bg-black/50 z-40" role="button" tabIndex={0} aria-label="Cerrar menú" onClick={() => setIsOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)} />}

      <aside className={`fixed lg:sticky top-0 left-0 h-screen bg-white shadow-lg transition-all duration-300 ease-in-out
        ${isOpen ? 'translate-x-0 z-50' : '-translate-x-full z-50 lg:translate-x-0'}
        ${collapsed ? 'lg:w-16 w-72' : 'w-72'}`}>
        <div className="flex flex-col h-full">
          {collapsed ? (
            <div className="flex justify-center p-2 border-b border-gray-200">
              <button type="button" onClick={toggleCollapsed} className="p-1.5 rounded-lg hover:bg-gray-100" aria-label="Expandir menú" title="Expandir menú">
                <IconoChevron size={18} className="text-gray-400 rotate-180" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="size-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-200">
                  <img src="/logo_sigirec.png" alt="SIGIREC" className="w-7 h-7 object-contain" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">SIGIREC</h2>
                  <p className="text-xs text-gray-500">Menú</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="lg:hidden p-2.5 rounded-lg hover:bg-gray-100 min-h-[44px] min-w-[44px]" aria-label="Cerrar menú">
                <IconoCerrar size={20} />
              </button>
              <button type="button" onClick={toggleCollapsed} className="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 min-h-[44px] min-w-[44px] items-center justify-center" aria-label="Colapsar menú" title="Colapsar menú">
                <IconoChevron size={18} className="text-gray-400" />
              </button>
            </div>
          )}

          <div className={`${collapsed ? 'p-2' : 'p-4'} border-b border-gray-200 bg-purple-50`}>
            <div className={`flex items-center ${collapsed ? 'flex-col gap-1' : 'gap-3'}`}>
              <div className={`${collapsed ? 'size-9' : 'size-12'} bg-purple-200 rounded-full flex items-center justify-center flex-shrink-0`} title={usuario?.nombres || usuario?.nombre_usuario}>
                <span className="text-purple-700 font-bold text-sm">{((usuario?.nombres || usuario?.nombre_usuario) || 'U').charAt(0).toUpperCase()}</span>
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{usuario?.nombres ? `${usuario.nombres} ${usuario.apellidos || ''}` : usuario?.nombre_usuario}</p>
                  <p className="text-xs text-purple-600 truncate">{generarRolLabel(usuario?.roles, usuario?.cargo)}</p>
                </div>
              )}
            </div>
          </div>

          <nav className={`flex-1 overflow-y-auto ${collapsed ? 'p-2' : 'p-4'}`}>
            {grupos.map((grupo) => {
              const expandido = gruposFinales[grupo.id] ?? false;
              return (
                <div key={grupo.id} className="mb-3">
                  {collapsed ? (
                    <div className="w-full px-2 py-1.5 flex justify-center" title={grupo.label}>
                      <div className="w-0.5 h-5 bg-gray-300 rounded-full" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleGrupo(grupo.id)}
                      className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-semibold text-gray-500 uppercase tracking-wider hover:bg-gray-100 transition-colors min-h-[44px]"
                    >
                      <span>{grupo.label}</span>
                      <svg className={`w-4 h-4 transition-transform ${expandido ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  )}

                  {expandido && !collapsed && (
                    <ul className="mt-1 space-y-1">
                      {grupo.modulos.map((modulo) => {
                        const active = isActive(modulo.path);
                        const Icono = iconos[modulo.icon] || IconoHome;
                        return (
                          <li key={modulo.id}>
                            <Link
                              to={modulo.path}
                              onClick={() => setIsOpen(false)}
                              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all text-sm ${active ? 'bg-purple-700 text-white shadow-md' : 'text-gray-700 hover:bg-purple-50 hover:text-purple-700'}`}
                            >
                              <Icono size={18} />
                              <span className="font-medium">{modulo.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            {collapsed && (
              <div className="mt-4 space-y-2">
                {grupos.flatMap((g) => g.modulos).map((modulo) => {
                  const active = isActive(modulo.path);
                  const Icono = iconos[modulo.icon] || IconoHome;
                  return (
                    <div key={modulo.id} className="flex justify-center">
                      <Link
                        to={modulo.path}
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-center size-9 rounded-lg transition-all ${active ? 'bg-purple-700 text-white shadow-md' : 'text-gray-500 hover:bg-purple-50 hover:text-purple-700'}`}
                        title={modulo.label}
                      >
                        <Icono size={18} />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </nav>

          <div className={`${collapsed ? 'p-2' : 'p-4'} border-t border-gray-200`}>
            <button
              type="button"
              onClick={onLogout}
              className={`flex items-center w-full py-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors min-h-[44px] ${collapsed ? 'justify-center px-2' : 'gap-3 px-4'}`}
              title={collapsed ? 'Cerrar Sesión' : ''}
            >
              <IconoSalir size={collapsed ? 18 : 20} />
              {!collapsed && <span className="font-medium">Cerrar Sesión</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
