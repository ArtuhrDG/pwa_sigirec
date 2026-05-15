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
import PaginaPerfil from './pages/PaginaPerfil'
import PaginaMotivosAporte from './pages/PaginaMotivosAporte'
import PaginaCobroAportes from './pages/PaginaCobroAportes'
import PaginaConsolidarAportes from './pages/PaginaConsolidarAportes'
import PaginaDeudas from './pages/PaginaDeudas'
import PaginaConsolidarDeudas from './pages/PaginaConsolidarDeudas'
import PaginaMovimientos from './pages/PaginaMovimientos'

function App() {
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
        <Route path="dashboard" element={
          <div className="text-center py-12">
            <h1 className="text-4xl font-bold text-purple-900 mb-4">SIGIREC</h1>
            <p className="text-gray-600 text-lg">
              Bienvenido al Sistema de Gestión Integral de Recaudación Comunitaria
            </p>
            <p className="text-green-600 font-medium mt-8">✅ Sesión activa</p>
          </div>
        } />
        <Route path="comuneros" element={<PaginaComuneros />} />
        <Route path="motivos-aporte" element={<PaginaMotivosAporte />} />
        <Route path="cobro-aportes" element={<PaginaCobroAportes />} />
        <Route path="consolidar-aportes" element={<PaginaConsolidarAportes />} />
        <Route path="deudas" element={<PaginaDeudas />} />
        <Route path="consolidar-deudas" element={<PaginaConsolidarDeudas />} />
        <Route path="movimientos" element={<PaginaMovimientos />} />
        <Route path="perfil" element={<PaginaPerfil />} />
      </Route>

      {/* Ruta no encontrada */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
