import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import NetworkStatusIndicator from './NetworkStatusIndicator';
import NotificacionesDropdown from './NotificacionesDropdown';
import PerfilModal from './PerfilModal';
import useAuthStore from '../context/authStore';

export default function DashboardLayout() {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const usuario = useAuthStore((s) => s.usuario);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto flex flex-col">
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex justify-end items-center gap-3">
            <NotificacionesDropdown />
            <button
              onClick={() => setPerfilAbierto(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700"
            >
              <div className="w-8 h-8 bg-purple-200 rounded-full flex items-center justify-center">
                <span className="text-purple-700 font-bold text-sm">{(usuario?.nombre_usuario || 'U').charAt(0).toUpperCase()}</span>
              </div>
              <span className="hidden sm:inline font-medium">{usuario?.nombre_usuario}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <Outlet />
        </div>
      </main>
      <NetworkStatusIndicator />
      <PerfilModal abierto={perfilAbierto} onCerrar={() => setPerfilAbierto(false)} />
    </div>
  );
}
