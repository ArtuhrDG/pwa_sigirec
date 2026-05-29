import { Routes, Route, Navigate } from 'react-router-dom'
import PaginaLogin from './pages/PaginaLogin'
import PaginaRegistro from './pages/PaginaRegistro'
import PaginaRecuperarContrasena from './pages/PaginaRecuperarContrasena'
import PaginaRestablecerContrasena from './pages/PaginaRestablecerContrasena'
import RutaProtegida from './components/RutaProtegida'
import DashboardLayout from './components/DashboardLayout'
import PaginaComuneros from './pages/PaginaComuneros'
import PaginaMotivosAporte from './pages/PaginaMotivosAporte'
import PaginaCobroAportes from './pages/PaginaCobroAportes'
import PaginaCobroAportesPorComunero from './pages/PaginaCobroAportesPorComunero'
import ErrorBoundary from './components/ErrorBoundary'
import PaginaMultas from './pages/PaginaMultas'
import PaginaMovimientos from './pages/PaginaMovimientos'
import PaginaConsolidacion from './pages/PaginaConsolidacion'
import PaginaDashboard from './pages/PaginaDashboard'
import PaginaMisCuentas from './pages/PaginaMisCuentas'
import PaginaNotificaciones from './pages/PaginaNotificaciones'
import PaginaDirectiva from './pages/PaginaDirectiva'
import PaginaDatosComunitarios from './pages/PaginaDatosComunitarios'

import { useEffect, useState } from 'react'
import syncQueueService from './services/syncQueueService'
import usePushSubscription from './hooks/usePushSubscription'
import useAuthStore from './context/authStore'

function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { estado, verificarYSubscribir } = usePushSubscription();
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (isAuthenticated && estado === 'inactivo' && 'Notification' in window && Notification.permission === 'default') {
      const timer = setTimeout(() => setShowPrompt(true), 1500);
      return () => clearTimeout(timer);
    }
    setShowPrompt(false);
  }, [isAuthenticated, estado]);

  useEffect(() => {
    const initOffline = async () => {
      if (navigator.onLine) {
        await syncQueueService.sincronizarTodo();
      }
    };
    initOffline();
  }, []);

  const handleActivar = async () => {
    setShowPrompt(false);
    await verificarYSubscribir();
  };

  return (
    <>
      {showPrompt && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-white rounded-lg shadow-xl border border-gray-200 px-6 py-4 w-full max-w-lg animate-slide-down">
          <p className="text-sm text-gray-700 mb-3 text-center">
            ¿Deseas recibir notificaciones sobre tus aportes, multas y novedades de la comunidad?
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => setShowPrompt(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 bg-gray-100 rounded-lg">Ahora no</button>
            <button onClick={handleActivar} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Activar</button>
          </div>
        </div>
      )}

    <Routes>
      <Route path="/login" element={<PaginaLogin />} />
      <Route path="/registro" element={<PaginaRegistro />} />
      <Route path="/recuperar-contrasena" element={<PaginaRecuperarContrasena />} />
      <Route path="/restablecer-contrasena/:token" element={<PaginaRestablecerContrasena />} />

      <Route
        path="/"
        element={
          <RutaProtegida>
            <DashboardLayout />
          </RutaProtegida>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<PaginaDashboard />} />
        <Route path="comuneros" element={<PaginaComuneros />} />
        <Route path="motivos-aporte" element={<PaginaMotivosAporte />} />
        <Route path="cobro-aportes" element={<PaginaCobroAportes />} />
        <Route path="cobro-aportes/comunero" element={<PaginaCobroAportesPorComunero />} />
        <Route path="multas" element={<ErrorBoundary><PaginaMultas /></ErrorBoundary>} />
        <Route path="movimientos" element={<PaginaMovimientos />} />
        <Route path="consolidacion" element={<ErrorBoundary><PaginaConsolidacion /></ErrorBoundary>} />
        <Route path="mis-cuentas" element={<PaginaMisCuentas />} />
        <Route path="notificaciones" element={<PaginaNotificaciones />} />
        <Route path="admin/directiva" element={<PaginaDirectiva />} />
        <Route path="admin/datos-comunitarios" element={<PaginaDatosComunitarios />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    </>
  )
}

export default App
