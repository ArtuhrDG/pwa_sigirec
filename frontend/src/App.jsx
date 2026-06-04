import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState, lazy, Suspense } from 'react'
import useOfflineStore from './context/offlineStore'
import usePushSubscription from './hooks/usePushSubscription'
import useAuthStore from './context/authStore'

// Componentes críticos (se cargan siempre)
import RutaProtegida from './components/RutaProtegida'
import DashboardLayout from './components/DashboardLayout'
import ErrorBoundary from './components/ErrorBoundary'
import PwaInstallPrompt from './components/PwaInstallPrompt'

// Páginas con lazy loading (code splitting por ruta)
const PaginaLogin = lazy(() => import('./pages/PaginaLogin'))
const PaginaRegistro = lazy(() => import('./pages/PaginaRegistro'))
const PaginaRecuperarContrasena = lazy(() => import('./pages/PaginaRecuperarContrasena'))
const PaginaRestablecerContrasena = lazy(() => import('./pages/PaginaRestablecerContrasena'))
const PaginaDashboard = lazy(() => import('./pages/PaginaDashboard'))
const PaginaComuneros = lazy(() => import('./pages/PaginaComuneros'))
const PaginaMotivosAporte = lazy(() => import('./pages/PaginaMotivosAporte'))
const PaginaCobroAportes = lazy(() => import('./pages/PaginaCobroAportes'))
const PaginaCobroAportesPorComunero = lazy(() => import('./pages/PaginaCobroAportesPorComunero'))
const PaginaMultas = lazy(() => import('./pages/PaginaMultas'))
const PaginaMovimientos = lazy(() => import('./pages/PaginaMovimientos'))
const PaginaConsolidacion = lazy(() => import('./pages/PaginaConsolidacion'))
const PaginaMisCuentas = lazy(() => import('./pages/PaginaMisCuentas'))
const PaginaNotificaciones = lazy(() => import('./pages/PaginaNotificaciones'))
const PaginaDirectiva = lazy(() => import('./pages/PaginaDirectiva'))
const PaginaDatosComunitarios = lazy(() => import('./pages/PaginaDatosComunitarios'))
const PaginaPerfil = lazy(() => import('./pages/PaginaPerfil'))
const PaginaParametros = lazy(() => import('./pages/PaginaParametros'))

// Spinner de carga para Suspense
function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="size-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Cargando…</p>
      </div>
    </div>
  )
}

function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { estado, verificarYSubscribir } = usePushSubscription();
  const [showPrompt, setShowPrompt] = useState(false);
  const inicializarOffline = useOfflineStore((s) => s.inicializar);
  const sincronizar = useOfflineStore((s) => s.sincronizar);

  // Inicializar el sistema offline (listeners de red, auto-sync, limpieza de caché)
  useEffect(() => {
    const cleanup = inicializarOffline();
    // Sincronizar al montar si hay conexión
    if (navigator.onLine) sincronizar();
    return cleanup;
  }, [inicializarOffline, sincronizar]);

  // Mostrar prompt de notificaciones push si es la primera vez
  useEffect(() => {
    if (isAuthenticated && estado === 'inactivo' && 'Notification' in window && Notification.permission === 'default') {
      const timer = setTimeout(() => setShowPrompt(true), 1500);
      return () => clearTimeout(timer);
    }
    setShowPrompt(false);
  }, [isAuthenticated, estado]);

  const handleActivar = async () => {
    setShowPrompt(false);
    await verificarYSubscribir();
  };

  return (
    <>
      <PwaInstallPrompt />
      {showPrompt && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-white rounded-lg shadow-xl border border-gray-200 px-6 py-4 w-full max-w-lg animate-slide-down">
          <p className="text-sm text-gray-700 mb-3 text-center">
            ¿Deseas recibir notificaciones sobre tus aportes, multas y novedades de la comunidad?
          </p>
          <div className="flex gap-3 justify-center">
            <button type="button" onClick={() => setShowPrompt(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 bg-gray-100 rounded-lg">Ahora no</button>
            <button type="button" onClick={handleActivar} className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Activar</button>
          </div>
        </div>
      )}

    <Suspense fallback={<LoadingFallback />}>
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
          <Route path="perfil" element={<PaginaPerfil />} />
          <Route path="admin/directiva" element={<PaginaDirectiva />} />
          <Route path="admin/datos-comunitarios" element={<PaginaDatosComunitarios />} />
          <Route path="admin/parametros" element={<PaginaParametros />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
    </>
  )
}

export default App
