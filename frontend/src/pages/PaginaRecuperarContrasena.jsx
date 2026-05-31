// =============================================================================
// Página Recuperar Contraseña - SIGIREC (HU-002)
// =============================================================================

import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function PaginaRecuperarContrasena() {
  const [email, setEmail] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError(''); setMensaje(''); setCargando(true);
    try {
      const respuesta = await api.post('/recuperacion/solicitar', { email });
      setMensaje(respuesta.data.mensaje);
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar la solicitud.');
    } finally { setCargando(false); }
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
            <p className="text-purple-200 text-center text-sm mt-2">Ingresa tu correo electrónico para recibir instrucciones</p>
          </div>

          <div className="px-8 py-6">
            {!enviado ? (
              <>
                {error && (<div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>)}
                <form onSubmit={manejarEnvio} className="space-y-6" id="formulario-recuperar">
                  <div>
                    <label htmlFor="email_recuperar" className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg></div>
                      <input type="email" id="email_recuperar" value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="tu_correo@ejemplo.com" required disabled={cargando} />
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Te enviaremos un enlace para restablecer tu contraseña</p>
                  </div>
                  <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                    {cargando ? (<span className="flex items-center justify-center"><svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>Enviando...</span>) : 'Enviar Enlace de Recuperación'}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="mb-6 flex justify-center"><div className="bg-green-100 rounded-full p-4"><svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div></div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">¡Correo Enviado!</h3>
                <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-6 text-left"><p className="text-purple-800 text-sm mb-2"><strong>Revisa tu bandeja de entrada</strong></p><p className="text-purple-700 text-sm">{mensaje}</p></div>
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 text-left"><p className="text-yellow-800 text-sm font-semibold mb-2">⏰ Importante:</p><ul className="text-yellow-700 text-sm space-y-1 list-disc list-inside"><li>El enlace expira en <strong>10 minutos</strong></li><li>Revisa también tu carpeta de spam</li><li>Solo puedes usar el enlace una vez</li></ul></div>
                <button type="button" onClick={() => { setEnviado(false); setEmail(''); setMensaje(''); }} className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver a enviar otro correo</button>
              </div>
            )}
            <div className="mt-8 pt-6 border-t border-gray-200 text-center">
              <Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver al inicio de sesión</Link>
            </div>
          </div>
        </div>
        <div className="mt-6 text-center"><p className="text-xs text-gray-600">© 2025 SIGIREC. Todos los derechos reservados.</p></div>
      </div>
    </div>
  );
}
