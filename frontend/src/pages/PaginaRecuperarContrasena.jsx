import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

// Pasos: 'formulario' | 'confirmar-correo' | 'sin-correo' | 'enviado'
export default function PaginaRecuperarContrasena() {
  const [tab, setTab] = useState('usuario'); // 'usuario' | 'email'
  const [paso, setPaso] = useState('formulario');

  const [nombreUsuario, setNombreUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [correoAlternativo, setCorreoAlternativo] = useState('');

  const [correoEnmascarado, setCorreoEnmascarado] = useState('');
  const [mensajeEnviado, setMensajeEnviado] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const limpiarError = () => setError('');

  // Paso 1a: verificar usuario y obtener correo enmascarado (sin enviar)
  const verificarUsuario = async (e) => {
    e.preventDefault(); limpiarError();
    if (!nombreUsuario.trim()) { setError('Ingresa tu nombre de usuario.'); return; }
    setCargando(true);
    try {
      const resp = await api.get(`/recuperacion/obtener-correo/${encodeURIComponent(nombreUsuario.trim())}`);
      setCorreoEnmascarado(resp.data.correoEnmascarado || '');
      setPaso('confirmar-correo');
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Usuario no encontrado o sin correo asociado.';
      // Si es 404 y el mensaje indica sin correo, ir al flujo de correo alternativo
      if (err.response?.status === 404 && msg.toLowerCase().includes('correo')) {
        setPaso('sin-correo');
      } else if (err.response?.status === 404) {
        setError('No existe una cuenta activa con ese nombre de usuario.');
      } else {
        setError(msg);
      }
    } finally { setCargando(false); }
  };

  // Paso 1b: enviar por correo directo
  const enviarPorEmail = async (e) => {
    e.preventDefault(); limpiarError(); setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar', { email });
      setMensajeEnviado(resp.data.mensaje);
      setCorreoEnmascarado('');
      setPaso('enviado');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar la solicitud.');
    } finally { setCargando(false); }
  };

  // Paso 2: el usuario confirma que tiene acceso al correo registrado → enviar
  const confirmarEnvioAlCorreoRegistrado = async () => {
    limpiarError(); setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar-por-usuario', { nombreUsuario: nombreUsuario.trim() });
      setMensajeEnviado(resp.data.mensaje);
      setPaso('enviado');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al enviar el correo. Intenta nuevamente.');
    } finally { setCargando(false); }
  };

  // Paso 2 alternativo: usar correo alternativo
  const enviarACorreoAlternativo = async (e) => {
    e.preventDefault(); limpiarError();
    if (!correoAlternativo.trim()) { setError('Ingresa un correo alternativo válido.'); return; }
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
      setError(err.response?.data?.mensaje || 'Error al enviar al correo alternativo.');
    } finally { setCargando(false); }
  };

  const reiniciar = () => {
    setPaso('formulario'); setNombreUsuario(''); setEmail('');
    setCorreoAlternativo(''); setCorreoEnmascarado(''); setMensajeEnviado(''); setError('');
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
              {paso === 'formulario' && 'Ingresa tus datos para recibir instrucciones'}
              {paso === 'confirmar-correo' && 'Confirma tu acceso al correo registrado'}
              {paso === 'sin-correo' && 'Ingresa un correo alternativo'}
              {paso === 'enviado' && 'Enlace enviado exitosamente'}
            </p>
          </div>

          <div className="px-8 py-6">
            {/* ─── PASO 1: Formulario inicial ─── */}
            {paso === 'formulario' && (
              <>
                {/* Tabs */}
                <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
                  <button type="button" onClick={() => { setTab('usuario'); limpiarError(); }} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'usuario' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    Nombre de Usuario
                  </button>
                  <button type="button" onClick={() => { setTab('email'); limpiarError(); }} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'email' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    Correo Electrónico
                  </button>
                </div>

                {error && <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}

                {tab === 'usuario' ? (
                  <form onSubmit={verificarUsuario} className="space-y-5">
                    <div>
                      <label htmlFor="usuario_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Nombre de Usuario</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        </div>
                        <input type="text" id="usuario_recuperar" value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Tu nombre de usuario" required disabled={cargando} autoComplete="username" />
                      </div>
                    </div>
                    <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                      {cargando ? 'Verificando...' : 'Verificar Usuario'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={enviarPorEmail} className="space-y-5">
                    <div>
                      <label htmlFor="email_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg>
                        </div>
                        <input type="email" id="email_recuperar" value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="tu_correo@ejemplo.com" required disabled={cargando} />
                      </div>
                    </div>
                    <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                      {cargando ? 'Enviando...' : 'Enviar Enlace de Recuperación'}
                    </button>
                  </form>
                )}
              </>
            )}

            {/* ─── PASO 2: Confirmar correo registrado ─── */}
            {paso === 'confirmar-correo' && (
              <div className="space-y-5">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-center">
                  <p className="text-sm text-blue-700 mb-2">Encontramos el correo registrado para <strong>{nombreUsuario}</strong>:</p>
                  <p className="text-2xl font-bold text-blue-900 tracking-widest">{correoEnmascarado}</p>
                </div>
                <p className="text-sm text-gray-600 text-center">¿Tienes acceso a este correo electrónico?</p>
                {error && <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={confirmarEnvioAlCorreoRegistrado}
                    disabled={cargando}
                    className="py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white font-semibold rounded-lg transition-all disabled:opacity-50 text-sm"
                  >
                    {cargando ? 'Enviando...' : 'Sí, enviar enlace'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { limpiarError(); setPaso('sin-correo'); }}
                    className="py-3 px-4 border-2 border-gray-300 text-gray-700 hover:border-gray-400 font-semibold rounded-lg transition-all text-sm"
                  >
                    No tengo acceso
                  </button>
                </div>
                <button type="button" onClick={reiniciar} className="w-full text-gray-400 hover:text-gray-600 text-xs text-center">← Volver</button>
              </div>
            )}

            {/* ─── PASO 3: Sin correo o sin acceso — correo alternativo ─── */}
            {paso === 'sin-correo' && (
              <div className="space-y-5">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
                  <p className="text-sm text-yellow-800 font-semibold mb-1">Ingresa un correo alternativo</p>
                  <p className="text-sm text-yellow-700">
                    {correoEnmascarado
                      ? `No tienes acceso a ${correoEnmascarado}. Ingresa otro correo donde recibirás el enlace.`
                      : 'Tu cuenta no tiene un correo registrado. Ingresa uno para recibir el enlace de recuperación.'}
                  </p>
                </div>
                <form onSubmit={enviarACorreoAlternativo} className="space-y-4">
                  <div>
                    <label htmlFor="correo_alt" className="block text-sm font-medium text-gray-700 mb-2">Correo Alternativo</label>
                    <input type="email" id="correo_alt" value={correoAlternativo} onChange={(e) => setCorreoAlternativo(e.target.value)} className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="mi_correo@ejemplo.com" required disabled={cargando} />
                    <p className="text-xs text-gray-500 mt-1">El enlace de recuperación se enviará a este correo.</p>
                  </div>
                  {error && <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}
                  <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50">
                    {cargando ? 'Enviando...' : 'Enviar a Correo Alternativo'}
                  </button>
                </form>
                <button type="button" onClick={() => { limpiarError(); setPaso(correoEnmascarado ? 'confirmar-correo' : 'formulario'); }} className="w-full text-gray-400 hover:text-gray-600 text-xs text-center">← Volver</button>
              </div>
            )}

            {/* ─── PASO 4: Enviado exitosamente ─── */}
            {paso === 'enviado' && (
              <div className="text-center py-6">
                <div className="mb-5 flex justify-center">
                  <div className="bg-green-100 rounded-full p-4">
                    <svg className="w-14 h-14 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">¡Correo Enviado!</h3>
                {correoEnmascarado && (
                  <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-4 text-left rounded-lg">
                    <p className="text-purple-800 text-sm font-semibold">Enviamos el enlace a:</p>
                    <p className="text-lg font-bold text-purple-900 tracking-wide mt-1">{correoEnmascarado}</p>
                  </div>
                )}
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
                <button type="button" onClick={reiniciar} className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver a intentar</button>
              </div>
            )}

            {/* Link volver al login */}
            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
              <Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver al inicio de sesión</Link>
            </div>
          </div>
        </div>
        <div className="mt-6 text-center"><p className="text-xs text-gray-600">© 2025 SIGIREC. Todos los derechos reservados.</p></div>
      </div>
    </div>
  );
                  <p className="text-sm text-yellow-800 font-semibold mb-1">No hay correo registrado</p>
                  <p className="text-sm text-yellow-700">Tu cuenta no tiene un correo electrónico asociado. Ingresa uno alternativo para recibir el enlace de recuperación.</p>
                </div>
                <form onSubmit={enviarAlt} className="space-y-5">
                  <div>
                    <label htmlFor="correo_alt" className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico Alternativo</label>
                    <input type="email" id="correo_alt" value={correoAlternativo} onChange={(e) => setCorreoAlternativo(e.target.value)} className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="mi_otro_correo@ejemplo.com" required disabled={cargando} />
                    <p className="text-xs text-gray-500 mt-1">El enlace se enviará a esta dirección</p>
                  </div>
                  {error && <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}
                  <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {cargando ? 'Enviando...' : 'Enviar a Correo Alternativo'}
                  </button>
                  <button type="button" onClick={reiniciar} className="w-full text-gray-500 hover:text-gray-700 text-sm text-center block">← Volver a intentar con otro usuario</button>
                </form>
              </div>
            ) : enviado ? (
              <div className="text-center py-8">
                <div className="mb-6 flex justify-center"><div className="bg-green-100 rounded-full p-4"><svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div></div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">¡Correo Enviado!</h3>
                {correoEnmascarado && (
                  <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-4 text-left">
                    <p className="text-purple-800 text-sm font-semibold">Enviamos el enlace a:</p>
                    <p className="text-lg font-bold text-purple-900 tracking-wide mt-1">{correoEnmascarado}</p>
                  </div>
                )}
                <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-6 text-left"><p className="text-purple-700 text-sm">{mensaje}</p></div>
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 text-left"><p className="text-yellow-800 text-sm font-semibold mb-2">Importante:</p><ul className="text-yellow-700 text-sm space-y-1 list-disc list-inside"><li>El enlace expira en <strong>10 minutos</strong></li><li>Revisa también tu carpeta de spam</li><li>Solo puedes usar el enlace una vez</li></ul></div>

                {/* ¿No recibiste? — alternativa */}
                <details className="mb-4 group">
                  <summary className="text-sm text-purple-700 hover:text-purple-800 font-medium cursor-pointer list-none flex items-center justify-center gap-1 select-none">
                    <svg className={`w-4 h-4 transition-transform group-open:rotate-90`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    ¿No recibiste el correo?
                  </summary>
                  <div className="mt-4 text-left">
                    <p className="text-sm text-gray-600 mb-3">Ingresa un correo alternativo para recibir el enlace:</p>
                    <form onSubmit={enviarAlt} className="space-y-3">
                      <input type="email" value={correoAlternativo} onChange={(e) => setCorreoAlternativo(e.target.value)} placeholder="otro_correo@ejemplo.com" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" required />
                      <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-2.5 px-4 rounded-lg transition-all text-sm disabled:opacity-50">
                        {cargando ? 'Enviando...' : 'Enviar a este correo alternativo'}
                      </button>
                    </form>
                  </div>
                </details>

                <button type="button" onClick={reiniciar} className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver a enviar</button>
              </div>
            ) : null}
            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
              <Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver al inicio de sesión</Link>
            </div>
          </div>
        </div>
        <div className="mt-6 text-center"><p className="text-xs text-gray-600">© 2025 SIGIREC. Todos los derechos reservados.</p></div>
      </div>
    </div>
  );
}