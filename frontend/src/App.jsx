// =============================================================================
// SIGIREC PWA - Componente Principal (App)
// =============================================================================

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
import PaginaConsolidarAportes from './pages/PaginaConsolidarAportes'
import ErrorBoundary from './components/ErrorBoundary'
import PaginaDeudas from './pages/PaginaDeudas'
import PaginaConsolidarDeudas from './pages/PaginaConsolidarDeudas'
import PaginaMultas from './pages/PaginaMultas'
import PaginaConsolidarMultas from './pages/PaginaConsolidarMultas'
import PaginaMovimientos from './pages/PaginaMovimientos'
import PaginaConsolidacion from './pages/PaginaConsolidacion'
import PaginaDashboard from './pages/PaginaDashboard'
import PaginaDirectiva from './pages/PaginaDirectiva'
import PaginaMisCuentas from './pages/PaginaMisCuentas'
import PaginaNotificaciones from './pages/PaginaNotificaciones'

import { useEffect } from 'react'
import syncQueueService from './services/syncQueueService'

function App() {
  useEffect(() => {
    const initOffline = async () => {
      if (navigator.onLine) {
        await syncQueueService.sincronizarTodo();
      }
    };
    initOffline();
  }, []);

  return (
    <Routes>
      {/* =================================================================
          Rutas públicas (Autenticación - Sprint 2)
          ================================================================= */}
      <Route path="/login" element={<PaginaLogin />} />
      <Route path="/registro" element={<PaginaRegistro />} />
      <Route path="/recuperar-contrasena" element={<PaginaRecuperarContrasena />} />
      <Route path="/restablecer-contrasena/:token" element={<PaginaRestablecerContrasena />} />

      {/* =================================================================
          Rutas protegidas (Sprint 3+)
          ================================================================= */}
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
        <Route path="consolidar-aportes" element={<PaginaConsolidarAportes />} />
        <Route path="deudas" element={<ErrorBoundary><PaginaDeudas /></ErrorBoundary>} />
        <Route path="consolidar-deudas" element={<PaginaConsolidarDeudas />} />
        <Route path="multas" element={<ErrorBoundary><PaginaMultas /></ErrorBoundary>} />
        <Route path="consolidar-multas" element={<PaginaConsolidarMultas />} />
        <Route path="movimientos" element={<PaginaMovimientos />} />
        <Route path="consolidacion" element={<ErrorBoundary><PaginaConsolidacion /></ErrorBoundary>} />
        <Route path="directiva" element={<PaginaDirectiva />} />
        <Route path="mis-cuentas" element={<PaginaMisCuentas />} />
        <Route path="notificaciones" element={<PaginaNotificaciones />} />
      </Route>

      {/* Ruta no encontrada */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
