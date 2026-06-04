import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function PaginaRecuperarContrasena() {
  const [tab, setTab] = useState('usuario');
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [correoAlternativo, setCorreoAlternativo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [correoEnmascarado, setCorreoEnmascarado] = useState('');
  const [sinCorreo, setSinCorreo] = useState(false);
  const [mostrarAlt, setMostrarAlt] = useState(false);

  const limpiar = () => { setError(''); setMensaje(''); };

  const enviarPorUsuario = async (e) => {
    e.preventDefault(); limpiar();
    if (!nombreUsuario.trim()) { setError('Ingresa tu nombre de usuario.'); return; }
    setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar-por-usuario', { nombreUsuario: nombreUsuario.trim() });
      const d = resp.data;
      if (d.sinCorreo) {
        setSinCorreo(true);
        setError('');
      } else if (d.correoEnmascarado) {
        setCorreoEnmascarado(d.correoEnmascarado);
        setMensaje(d.mensaje);
        setEnviado(true);
      } else {
        setMensaje(d.mensaje);
        setEnviado(true);
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar la solicitud.');
    } finally { setCargando(false); }
  };

  const enviarAlt = async (e) => {
    e.preventDefault(); limpiar();
    if (!correoAlternativo.trim()) { setError('Ingresa un correo alternativo.'); return; }
    setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar-correo-alternativo', {
        nombreUsuario: nombreUsuario.trim(),
        correoAlternativo: correoAlternativo.trim(),
      });
      setCorreoEnmascarado(resp.data.correoEnmascarado || '');
      setMensaje(resp.data.mensaje);
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar.');
    } finally { setCargando(false); }
  };

  const enviarPorEmail = async (e) => {
    e.preventDefault(); limpiar(); setCargando(true);
    try {
      const resp = await api.post('/recuperacion/solicitar', { email });
      setMensaje(resp.data.mensaje);
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar la solicitud.');
    } finally { setCargando(false); }
  };

  const reiniciar = () => {
    setEnviado(false); setSinCorreo(false); setMostrarAlt(false);
    setNombreUsuario(''); setEmail(''); setCorreoAlternativo('');
    setMensaje(''); setCorreoEnmascarado('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-700 to-purple-900 px-8 py-6">
            <div className="flex items-center justify-center mb-2">
              <div className="bg-white rounded-full p-3">
                <svg className="w-8 h-8 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white text-center">Recuperar Contraseña</h1>
            <p className="text-purple-200 text-center text-sm mt-2">
              {tab === 'usuario' ? 'Ingresa tu nombre de usuario para recibir instrucciones' : 'Ingresa tu correo electrónico'}
            </p>
          </div>

          <div className="px-8 py-6">
            {!enviado && !sinCorreo ? (
              <>
                <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
                  <button type="button" onClick={() => { setTab('usuario'); limpiar(); }} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'usuario' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Nombre de Usuario</button>
                  <button type="button" onClick={() => { setTab('email'); limpiar(); }} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${tab === 'email' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>Correo Electrónico</button>
                </div>

                {error && <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}

                {tab === 'usuario' ? (
                  <form onSubmit={enviarPorUsuario} className="space-y-6">
                    <div>
                      <label htmlFor="usuario_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Nombre de Usuario</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg></div>
                        <input type="text" id="usuario_recuperar" value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Tu nombre de usuario" required disabled={cargando} autoComplete="username" />
                      </div>
                    </div>
                    <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                      {cargando ? 'Enviando...' : 'Enviar Enlace de Recuperación'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={enviarPorEmail} className="space-y-6">
                    <div>
                      <label htmlFor="email_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg></div>
                        <input type="email" id="email_recuperar" value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="tu_correo@ejemplo.com" required disabled={cargando} />
                      </div>
                    </div>
                    <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                      {cargando ? 'Enviando...' : 'Enviar Enlace de Recuperación'}
                    </button>
                  </form>
                )}
              </>
            ) : sinCorreo && !mostrarAlt ? (
              <div className="space-y-5">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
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