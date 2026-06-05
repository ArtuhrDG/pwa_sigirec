import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';

export default function PaginaRecuperarContrasena() {
  const location = useLocation();
  
  // Pasos: 'usuario' | 'confirmar-correo' | 'correo-alternativo' | 'enviado'
  const [paso, setPaso] = useState('usuario');
  const [nombreUsuario, setNombreUsuario] = useState('');
  
  const [correoEnmascarado, setCorreoEnmascarado] = useState('');
  const [emailConfirmacion, setEmailConfirmacion] = useState('');
  const [correoAlternativo, setCorreoAlternativo] = useState('');
  const [mensajeEnviado, setMensajeEnviado] = useState('');
  
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const limpiarError = () => setError('');

  // Cargar nombre de usuario desde el login si fue proporcionado
  useEffect(() => {
    const usuarioLog = location.state?.nombreUsuario;
    if (usuarioLog && usuarioLog.trim()) {
      setNombreUsuario(usuarioLog.trim());
      obtenerCorreo(usuarioLog.trim());
    }
  }, [location.state]);

  const obtenerCorreo = async (username) => {
    limpiarError();
    setCargando(true);
    try {
      const resp = await api.get(`/recuperacion/obtener-correo/${encodeURIComponent(username)}`);
      setCorreoEnmascarado(resp.data.correoEnmascarado || '');
      setPaso('confirmar-correo');
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Usuario no encontrado o sin correo asociado.';
      if (err.response?.status === 404 && msg.toLowerCase().includes('correo')) {
        setPaso('correo-alternativo');
      } else if (err.response?.status === 404) {
        setError('No existe una cuenta activa con ese nombre de usuario.');
      } else {
        setError(msg);
      }
    } finally {
      setCargando(false);
    }
  };

  const manejarBuscarUsuario = (e) => {
    e.preventDefault();
    if (!nombreUsuario.trim()) {
      setError('Por favor, ingresa tu nombre de usuario.');
      return;
    }
    obtenerCorreo(nombreUsuario.trim());
  };

  const manejarConfirmarEmail = async (e) => {
    e.preventDefault();
    limpiarError();
    if (!emailConfirmacion.trim()) {
      setError('Por favor, escribe tu correo electrónico completo.');
      return;
    }
    setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar-por-usuario', {
        nombreUsuario: nombreUsuario.trim(),
        emailConfirmacion: emailConfirmacion.trim(),
      });
      setMensajeEnviado(resp.data.mensaje);
      setPaso('enviado');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'El correo electrónico no coincide o hubo un error.');
    } finally {
      setCargando(false);
    }
  };

  const manejarCorreoAlternativo = async (e) => {
    e.preventDefault();
    limpiarError();
    if (!correoAlternativo.trim()) {
      setError('Por favor, ingresa un correo electrónico alternativo.');
      return;
    }
    setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar-correo-alternativo', {
        nombreUsuario: nombreUsuario.trim(),
        correoAlternativo: correoAlternativo.trim(),
      });
      setCorreoEnmascarado(resp.data.correoEnmascarado || correoAlternativo.trim());
      setMensajeEnviado(resp.data.mensaje);
      setPaso('enviado');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al enviar enlace al correo alternativo.');
    } finally {
      setCargando(false);
    }
  };

  const reiniciar = () => {
    setPaso('usuario');
    setNombreUsuario('');
    setCorreoEnmascarado('');
    setEmailConfirmacion('');
    setCorreoAlternativo('');
    setMensajeEnviado('');
    limpiarError();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Encabezado */}
          <div className="bg-gradient-to-r from-purple-700 to-purple-900 px-8 py-6">
            <div className="flex items-center justify-center mb-2">
              <div className="bg-white rounded-full p-3">
                <svg className="w-8 h-8 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white text-center">Recuperar Contraseña</h1>
            <p className="text-purple-200 text-center text-sm mt-2">
              {paso === 'usuario' && 'Ingresa tu usuario para comenzar'}
              {paso === 'confirmar-correo' && 'Confirma tu correo registrado'}
              {paso === 'correo-alternativo' && 'Ingresa un correo alternativo'}
              {paso === 'enviado' && 'Enlace enviado exitosamente'}
            </p>
          </div>

          <div className="px-8 py-6">
            {error && (
              <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg">
                <p className="text-red-700 text-sm font-semibold">Error</p>
                <p className="text-red-600 text-sm mt-1">{error}</p>
              </div>
            )}

            {/* Paso 1: Ingresar Usuario */}
            {paso === 'usuario' && (
              <form onSubmit={manejarBuscarUsuario} className="space-y-5">
                <p className="text-sm text-gray-600">
                  Para restablecer tu contraseña, ingresa tu nombre de usuario. Te ayudaremos a confirmar tu identidad.
                </p>
                <div>
                  <label htmlFor="usuario_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Nombre de Usuario</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      id="usuario_recuperar"
                      value={nombreUsuario}
                      onChange={(e) => setNombreUsuario(e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Tu nombre de usuario"
                      required
                      disabled={cargando}
                      autoComplete="username"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={cargando}
                  className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cargando ? 'Verificando...' : 'Buscar Cuenta'}
                </button>
              </form>
            )}

            {/* Paso 2: Confirmar Correo Registrado */}
            {paso === 'confirmar-correo' && (
              <form onSubmit={manejarConfirmarEmail} className="space-y-5">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-center">
                  <p className="text-sm text-blue-700 mb-2">
                    Tu cuenta tiene un correo electrónico asociado:
                  </p>
                  <p className="text-xl font-bold text-blue-900 tracking-wider">
                    {correoEnmascarado}
                  </p>
                </div>
                <p className="text-sm text-gray-600">
                  Para confirmar que es tu cuenta, ingresa tu correo electrónico completo abajo:
                </p>
                <div>
                  <label htmlFor="email_confirmacion" className="block text-sm font-medium text-gray-700 mb-2">
                    Correo Electrónico Completo
                  </label>
                  <input
                    type="email"
                    id="email_confirmacion"
                    value={emailConfirmacion}
                    onChange={(e) => setEmailConfirmacion(e.target.value)}
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="ejemplo@correo.com"
                    required
                    disabled={cargando}
                  />
                </div>
                
                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={cargando}
                    className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
                  >
                    {cargando ? 'Enviando...' : 'Verificar y Enviar Enlace'}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => { limpiarError(); setPaso('correo-alternativo'); }}
                    className="w-full py-2.5 border-2 border-gray-300 text-gray-700 hover:border-gray-400 font-semibold rounded-lg transition-all text-sm"
                  >
                    No tengo acceso / Usar correo alternativo
                  </button>
                  
                  <button
                    type="button"
                    onClick={reiniciar}
                    className="w-full text-gray-400 hover:text-gray-600 text-xs text-center block"
                  >
                    ← Volver a ingresar usuario
                  </button>
                </div>
              </form>
            )}

            {/* Paso 3: Correo Alternativo */}
            {paso === 'correo-alternativo' && (
              <form onSubmit={manejarCorreoAlternativo} className="space-y-5">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
                  <p className="text-sm text-yellow-800 font-semibold mb-1">
                    Correo electrónico alternativo
                  </p>
                  <p className="text-sm text-yellow-700">
                    Ingresa un correo electrónico actual al cual tengas acceso para recibir las instrucciones de recuperación.
                  </p>
                </div>
                <div>
                  <label htmlFor="correo_alternativo" className="block text-sm font-medium text-gray-700 mb-2">
                    Correo Alternativo
                  </label>
                  <input
                    type="email"
                    id="correo_alternativo"
                    value={correoAlternativo}
                    onChange={(e) => setCorreoAlternativo(e.target.value)}
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="mi_otro_correo@ejemplo.com"
                    required
                    disabled={cargando}
                  />
                </div>
                
                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={cargando}
                    className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
                  >
                    {cargando ? 'Enviando...' : 'Enviar a Correo Alternativo'}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => { limpiarError(); setPaso(correoEnmascarado ? 'confirmar-correo' : 'usuario'); }}
                    className="w-full text-gray-400 hover:text-gray-600 text-xs text-center block"
                  >
                    ← Volver
                  </button>
                </div>
              </form>
            )}

            {/* Paso 4: Enviado */}
            {paso === 'enviado' && (
              <div className="text-center py-6">
                <div className="mb-5 flex justify-center">
                  <div className="bg-green-100 rounded-full p-4">
                    <svg className="w-14 h-14 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">¡Correo Enviado!</h3>
                <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-4 text-left rounded-lg">
                  <p className="text-purple-800 text-sm font-semibold">Enviamos el enlace a:</p>
                  <p className="text-lg font-bold text-purple-900 tracking-wide mt-1 truncate">
                    {correoEnmascarado}
                  </p>
                </div>
                {mensajeEnviado && (
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4 text-left rounded-lg">
                    <p className="text-blue-700 text-sm">{mensajeEnviado}</p>
                  </div>
                )}
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-5 text-left rounded-lg">
                  <p className="text-yellow-800 text-sm font-semibold mb-1">Importante:</p>
                  <ul className="text-yellow-700 text-sm space-y-1 list-disc list-inside">
                    <li>El enlace expira en <strong>10 minutos</strong></li>
                    <li>Revisa también tu carpeta de spam</li>
                    <li>Solo puedes usar el enlace una vez</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={reiniciar}
                  className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline"
                >
                  ← Volver a intentar
                </button>
              </div>
            )}

            {/* Link volver al login */}
            {paso !== 'enviado' && (
              <div className="mt-6 pt-6 border-t border-gray-200 text-center">
                <Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">
                  ← Volver al inicio de sesión
                </Link>
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-600">© 2025 SIGIREC. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
}