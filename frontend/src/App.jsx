// =============================================================================
// SIGIREC PWA - Componente Principal (App)
// =============================================================================
// Maneja el enrutamiento principal de la aplicación

import { Routes, Route, Navigate } from 'react-router-dom'

function App() {
  return (
    <Routes>
      {/* =================================================================
          Rutas públicas (Autenticación)
          ================================================================= */}
      {/* Se implementarán en el Sprint 2:
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
      */}

      {/* =================================================================
          Rutas protegidas (dentro del layout principal)
          ================================================================= */}
      {/* Se implementarán en sprints posteriores:
          <Route path="/" element={<LayoutPrincipal />}>
            <Route index element={<Dashboard />} />
            <Route path="comuneros" element={<Comuneros />} />
            <Route path="aportes" element={<Aportes />} />
            <Route path="deudas" element={<Deudas />} />
            <Route path="balance" element={<Balance />} />
            <Route path="directiva" element={<Directiva />} />
            <Route path="perfil" element={<Perfil />} />
            <Route path="notificaciones" element={<Notificaciones />} />
          </Route>
      */}

      {/* Ruta temporal - página de inicio */}
      <Route
        path="/"
        element={
          <div className="min-h-screen bg-slate-900 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-white mb-4">
                SIGIREC
              </h1>
              <p className="text-slate-400 text-lg">
                Sistema de Gestión Integral de Recaudación Comunitaria
              </p>
              <div className="mt-8 flex gap-3 justify-center">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-medium">
                  ✅ React {/* React 19 */}
                </span>
                <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-sm font-medium">
                  ✅ Tailwind CSS
                </span>
                <span className="px-3 py-1 rounded-full bg-violet-500/20 text-violet-400 text-sm font-medium">
                  ✅ PWA
                </span>
              </div>
            </div>
          </div>
        }
      />

      {/* Ruta no encontrada */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
