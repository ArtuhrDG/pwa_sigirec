// =============================================================================
// Página de Inicio de Sesión - SIGIREC (HU-003)
// =============================================================================

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../context/authStore';
import servicioAuth from '../services/servicioAuth';

export default function PaginaLogin() {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mostrarRecuperacion, setMostrarRecuperacion] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  const { isAuthenticated, login } = useAuthStore();
  const navegar = useNavigate();

  // Redirigir si ya está autenticado
  useEffect(() => {
    if (isAuthenticated) {
      navegar('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navegar]);

  const manejarLogin = async (e) => {
    e.preventDefault();

    if (!nombreUsuario.trim() || !contrasena.trim()) return;

    if (nombreUsuario.toLowerCase() === contrasena.toLowerCase()) {
      setError('La contraseña no puede ser igual al nombre de usuario');
      return;
    }

    setError('');
    setMostrarRecuperacion(false);
    setCargando(true);

    try {
      const respuesta = await servicioAuth.login(nombreUsuario, contrasena);

      if (respuesta.ok) {
        const rolesNombres = respuesta.datos.usuario.roles.map(
          (r) => r.nombre_rol
        );
        login(
          { ...respuesta.datos.usuario, roles: rolesNombres },
          respuesta.datos.token
        );
        navegar('/dashboard', { replace: true });
      }
    } catch (err) {
      // Cuenta bloqueada (423)
      if (err.response?.status === 423) {
        const mensaje =
          err.response.data.mensaje || 'Cuenta bloqueada temporalmente.';
        setError(mensaje);
        setMostrarRecuperacion(true);
        setCargando(false);
        return;
      }

      // Credenciales incorrectas (401)
      if (err.response?.status === 401) {
        const mensaje =
          err.response.data.mensaje || 'Credenciales incorrectas.';
        setError(mensaje);
        setMostrarRecuperacion(true);
        setCargando(false);
        return;
      }

      // Usuario inactivo (403)
      if (err.response?.status === 403) {
        setError(
          err.response.data.mensaje ||
          'Usuario inactivo. Contacte al administrador.'
        );
        setCargando(false);
        return;
      }

      // Error genérico
      setError(err.message || 'Error al iniciar sesión. Intente nuevamente.');
      setMostrarRecuperacion(true);
    } finally {
      setCargando(false);
    }
  };

  const cerrarError = () => {
    setError('');
    setMostrarRecuperacion(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* Sección Izquierda - Branding (solo desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900 via-purple-700 to-purple-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
        </div>

        <div className="relative z-10 flex flex-col justify-center items-center w-full px-12 text-white">
          <div className="mb-8">
            <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center shadow-2xl">
              <svg className="w-20 h-20 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>

          <h1 className="text-5xl font-bold text-center mb-4">SIGIREC</h1>

          <p className="text-xl text-center text-purple-200 max-w-md">
            Sistema de Gestión Integral de Recursos Económicos Comunitarios
          </p>

          <div className="mt-12 flex flex-col items-center">
            <div className="flex space-x-2 mb-4">
              <div className="w-3 h-3 bg-purple-300 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
              <div className="w-3 h-3 bg-purple-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-3 h-3 bg-purple-300 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
            </div>
            <p className="text-sm text-purple-300">
              Gestiona las finanzas de tu comunidad
            </p>
          </div>
        </div>
      </div>

      {/* Sección Derecha - Formulario de Login */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* Logo para móvil */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-purple-700 rounded-full flex items-center justify-center shadow-lg mb-4">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-purple-900">SIGIREC</h1>
          </div>

          {/* Título del formulario */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              Bienvenido
            </h2>
            <p className="text-gray-600">Inicia sesión para continuar</p>
          </div>

          {/* Mensaje de error */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg shadow-md animate-shake">
              <div className="flex items-start justify-between">
                <div className="flex items-start w-full">
                  <svg className="w-5 h-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-red-800 font-semibold text-sm mb-2">
                      {error.includes('BLOQUEADA') || error.includes('bloqueada')
                        ? '🔒 Cuenta Bloqueada por Seguridad'
                        : 'Error de autenticación'}
                    </p>
                    <div className="text-red-700 text-sm whitespace-pre-line leading-relaxed">
                      {error}
                    </div>
                  </div>
                </div>
                <button type="button"
                  onClick={cerrarError}
                  className="text-red-400 hover:text-red-600 transition-colors ml-4 flex-shrink-0"
                  aria-label="Cerrar mensaje"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={manejarLogin} className="space-y-6" id="formulario-login">
            {/* Campo Usuario */}
            <div>
              <label htmlFor="nombre_usuario" className="block text-sm font-medium text-gray-700 mb-2">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <input
                  type="text"
                  id="nombre_usuario"
                  name="nombre_usuario"
                  value={nombreUsuario}
                  onChange={(e) => setNombreUsuario(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all invalid:border-red-500 focus:invalid:ring-red-500"
                  placeholder="Ingrese su usuario"
                  autoComplete="username"
                  disabled={cargando}
                  required
                  title="Por favor, ingrese su nombre de usuario"
                />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div>
              <label htmlFor="contrasena" className="block text-sm font-medium text-gray-700 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={mostrarContrasena ? 'text' : 'password'}
                  id="contrasena"
                  name="contrasena"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all invalid:border-red-500 focus:invalid:ring-red-500"
                  placeholder="Ingrese su contraseña"
                  autoComplete="current-password"
                  disabled={cargando}
                  required
                  title="Por favor, ingrese su contraseña"
                />
                <button type="button"
                  onClick={() => setMostrarContrasena(!mostrarContrasena)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {mostrarContrasena ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Botón de Login */}
            <button
              type="submit"
              disabled={cargando}
              id="boton-login"
              className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {cargando ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-3 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Iniciando sesión...
                </span>
              ) : (
                'Iniciar Sesión'
              )}
            </button>
          </form>

          {/* Enlaces adicionales */}
          <div className="mt-6 space-y-3">
            {mostrarRecuperacion && (
              <div className="text-center animate-fade-in">
                <Link
                  to="/recuperar-contrasena"
                  state={{ nombreUsuario }}
                  className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            )}

            <div className="text-center">
              <span className="text-gray-600 text-sm">¿No tienes cuenta? </span>
              <Link
                to="/registro"
                className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline"
              >
                Regístrate aquí
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-xs text-gray-500">
              © 2025 SIGIREC. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
