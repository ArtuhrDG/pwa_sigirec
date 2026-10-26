import { useState, useRef, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import OfflineBanner from './OfflineBanner';
import NotificacionesDropdown from './NotificacionesDropdown';
import PerfilModal from './PerfilModal';
import SelectorPeriodo from './SelectorPeriodo';
import ScrollToTop from './ScrollToTop';
import useAuthStore from '../context/authStore';
import useOfflineStore from '../context/offlineStore';
import { IconoPerfil, IconoSalir } from '../utils/iconos';

// Mapa de rutas a nombres de página
const NOMBRES_PAGINA = {
  '/dashboard': 'Dashboard',
  '/mis-cuentas': 'Mis Contribuciones',
  '/comuneros': 'Comuneros',
  '/motivos-aporte': 'Motivos de Aporte',
  '/cobro-aportes': 'Cobro de Aportes',
  '/cobro-aportes/comunero': 'Aportes por Comunero',
  '/multas': 'Gestión de Multas',
  '/movimientos': 'Movimientos',
  '/consolidacion': 'Consolidar Ingresos',
  '/admin/directiva': 'Gestión Directivas',
  '/admin/datos-comunitarios': 'Datos Comunitarios',
  '/admin/parametros': 'Parámetros del Sistema',
  '/notificaciones': 'Notificaciones',
};

export default function DashboardLayout() {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState(() => {
    try {
      const guardado = sessionStorage.getItem('sigirec_periodo_seleccionado');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });

  const handleCambioPeriodo = (periodo) => {
    setPeriodoSeleccionado(periodo);
    try {
      if (periodo) sessionStorage.setItem('sigirec_periodo_seleccionado', JSON.stringify(periodo));
      else sessionStorage.removeItem('sigirec_periodo_seleccionado');
    } catch { /* silent */ }
  };
  const menuRef = useRef(null);
  const usuario = useAuthStore((s) => s.usuario);
  const navigate = useNavigate();
  const location = useLocation();

  const nombrePagina = NOMBRES_PAGINA[location.pathname] ?? 'SIGIREC';

  useEffect(() => {
    const handleClick = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuAbierto(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const logout = useAuthStore((s) => s.logout);
  const pendientesSync = useOfflineStore((s) => s.pendientes);
  const limpiarAlCerrarSesion = useOfflineStore((s) => s.limpiarAlCerrarSesion);

  const handleLogout = async () => {
    // Advertir si hay operaciones pendientes de sincronización
    if (pendientesSync > 0) {
      const confirmar = window.confirm(
        `Tienes ${pendientesSync} operación(es) pendiente(s) de sincronización que aún no se han enviado al servidor.\n\nSi cierras sesión, estos registros se perderán.\n\n¿Deseas continuar?`
      );
      if (!confirmar) return;
    }
    await limpiarAlCerrarSesion();
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-dvh bg-gray-100 overflow-hidden">
      <Sidebar onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto flex flex-col min-w-0">
        {/* Header sticky siempre visible */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
          <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
            {/* Espacio para el botón hamburguesa */}
            <div className="w-10 flex-shrink-0" />

            {/* Nombre de la página */}
            <h1 className="text-base sm:text-lg font-bold text-gray-800 flex-1 truncate">
              {nombrePagina}
            </h1>

            <div className="hidden md:flex items-center">
              <SelectorPeriodo label="Período" value={periodoSeleccionado} onChange={handleCambioPeriodo} />
            </div>

            {/* Notificaciones */}
            <NotificacionesDropdown />

            {/* Menú de usuario */}
            <div ref={menuRef} className="relative flex-shrink-0">
              <button
                type="button"
                onClick={() => setMenuAbierto(!menuAbierto)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700"
              >
                <div className="size-8 bg-purple-200 rounded-full flex items-center justify-center">
                  <span className="text-purple-700 font-bold text-sm">{((usuario?.nombres || usuario?.nombre_usuario) || 'U').charAt(0).toUpperCase()}</span>
                </div>
                <span className="hidden sm:inline font-medium truncate max-w-[120px]">{usuario?.nombres ? `${usuario.nombres} ${usuario.apellidos || ''}` : usuario?.nombre_usuario}</span>
                <svg className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ${menuAbierto ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {menuAbierto && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                  <button
                    type="button"
                    onClick={() => { setMenuAbierto(false); setPerfilAbierto(true); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-colors text-sm rounded-t-lg"
                  >
                    <IconoPerfil size={18} />
                    <span>Actualizar Perfil</span>
                  </button>
                  <div className="border-t border-gray-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors text-sm rounded-b-lg"
                  >
                    <IconoSalir size={18} />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Selector de periodo en mobile — fila secundaria */}
          <div className="md:hidden px-4 pb-2 flex items-center gap-2 border-t border-gray-100 pt-2">
            <SelectorPeriodo label="Período" value={periodoSeleccionado} onChange={handleCambioPeriodo} />
          </div>
        </header>

        {/* Banner de estado offline / sincronización */}
        <OfflineBanner />

        <div className="flex-1 container mx-auto px-2 sm:px-4 lg:px-6 py-4 lg:py-6">
          <Outlet context={{ periodoSeleccionado }} />
        </div>
      </main>
      <ScrollToTop />
      <PerfilModal abierto={perfilAbierto} onCerrar={() => setPerfilAbierto(false)} />
    </div>
  );
}
