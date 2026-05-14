// =============================================================================
// SIGIREC PWA - Componente Principal (App)
// =============================================================================

import { Routes, Route, Navigate } from 'react-router-dom'
import PaginaLogin from './pages/PaginaLogin'
import PaginaRegistro from './pages/PaginaRegistro'
import PaginaRecuperarContrasena from './pages/PaginaRecuperarContrasena'
import PaginaRestablecerContrasena from './pages/PaginaRestablecerContrasena'
import RutaProtegida from './components/RutaProtegida'

// Placeholder temporal de Dashboard (se reemplazará en Sprint 3)
function PaginaDashboard() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-purple-900 mb-4">SIGIREC</h1>
        <p className="text-gray-600 text-lg mb-6">
          Bienvenido al Sistema de Gestión Integral de Recaudación Comunitaria
        </p>
        <p className="text-green-600 font-medium mb-8">✅ Sesión activa</p>
        <button
          onClick={() => {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = '/login';
          }}
          className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all"
        >
          Cerrar Sesión
        </button>
      </div>
    </div>
  )
}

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
          Rutas protegidas
          ================================================================= */}
      <Route
        path="/dashboard"
        element={
          <RutaProtegida>
            <PaginaDashboard />
          </RutaProtegida>
        }
      />

      {/* Ruta raíz redirige a login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Ruta no encontrada */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
