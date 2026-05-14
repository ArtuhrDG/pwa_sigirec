// =============================================================================
// Página Restablecer Contraseña - SIGIREC (HU-002)
// =============================================================================

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

export default function PaginaRestablecerContrasena() {
  const { token } = useParams();
  const navegar = useNavigate();
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [validandoToken, setValidandoToken] = useState(true);
  const [tokenValido, setTokenValido] = useState(false);
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  useEffect(() => {
    const validar = async () => {
      try {
        const resp = await api.get(`/recuperacion/validar/${token}`);
        if (resp.data.valido) { setTokenValido(true); setNombreUsuario(resp.data.nombreUsuario); }
        else { setTokenValido(false); setError(resp.data.mensaje); }
      } catch (err) {
        setTokenValido(false); setError(err.response?.data?.mensaje || 'Enlace no válido o expirado.');
      } finally { setValidandoToken(false); }
    };
    validar();
  }, [token]);

  const manejarEnvio = async (e) => {
    e.preventDefault(); setError('');
    if (nuevaContrasena !== confirmarContrasena) { setError('Las contraseñas no coinciden.'); return; }
    if (nuevaContrasena.length < 8) { setError('Mínimo 8 caracteres.'); return; }
    if (!/[a-zA-Z]/.test(nuevaContrasena) || !/\d/.test(nuevaContrasena)) { setError('Debe contener al menos una letra y un número.'); return; }
    setCargando(true);
    try {
      const resp = await api.post('/recuperacion/restablecer', { token, nueva_contrasena: nuevaContrasena, confirmar_contrasena: confirmarContrasena });
      setMensaje(resp.data.mensaje); setExito(true);
      setTimeout(() => navegar('/login'), 3000);
    } catch (err) { setError(err.response?.data?.mensaje || 'Error al restablecer.'); }
    finally { setCargando(false); }
  };

  if (validandoToken) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100">
      <div className="text-center"><svg className="animate-spin h-12 w-12 text-purple-700 mx-auto mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg><p className="text-gray-600">Validando enlace...</p></div>
    </div>
  );

  if (!tokenValido) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center">
        <div className="bg-red-100 rounded-full p-4 inline-block mb-4"><svg className="w-16 h-16 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Enlace No Válido</h2>
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 text-left"><p className="text-red-700 text-sm">{error}</p></div>
        <div className="space-y-3">
          <Link to="/recuperar-contrasena" className="block w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all text-center">Solicitar Nuevo Enlace</Link>
          <Link to="/login" className="block w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-lg transition-all text-center">Volver al Login</Link>
        </div>
      </div>
    </div>
  );

  if (exito) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center">
        <div className="bg-green-100 rounded-full p-4 inline-block mb-4"><svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">¡Contraseña Restablecida!</h2>
        <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6 text-left"><p className="text-green-700 text-sm">{mensaje}</p></div>
        <p className="text-gray-600 text-sm mb-6">Serás redirigido al login...</p>
        <Link to="/login" className="inline-block bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-6 rounded-lg transition-all">Ir al Login</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-purple-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-700 to-purple-900 px-8 py-6">
            <div className="flex items-center justify-center mb-2"><div className="bg-white rounded-full p-3"><svg className="w-8 h-8 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg></div></div>
            <h1 className="text-2xl font-bold text-white text-center">Restablecer Contraseña</h1>
            <p className="text-purple-200 text-center text-sm mt-2">Hola, <strong>{nombreUsuario}</strong></p>
          </div>
          <div className="px-8 py-6">
            {error && <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg"><p className="text-red-700 text-sm">{error}</p></div>}
            <form onSubmit={manejarEnvio} className="space-y-5" id="formulario-restablecer">
              <div>
                <label htmlFor="nueva_contrasena" className="block text-sm font-medium text-gray-700 mb-2">Nueva Contraseña</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg></div>
                  <input type={mostrarContrasena ? 'text' : 'password'} id="nueva_contrasena" value={nuevaContrasena} onChange={(e) => setNuevaContrasena(e.target.value)} className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Mínimo 8 caracteres" required disabled={cargando} />
                  <button type="button" onClick={() => setMostrarContrasena(!mostrarContrasena)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"><svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mostrarContrasena ? "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M3 3l18 18" : "M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"} /></svg></button>
                </div>
              </div>
              <div>
                <label htmlFor="confirmar_nueva" className="block text-sm font-medium text-gray-700 mb-2">Confirmar Contraseña</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                  <input type={mostrarContrasena ? 'text' : 'password'} id="confirmar_nueva" value={confirmarContrasena} onChange={(e) => setConfirmarContrasena(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent" placeholder="Repite tu contraseña" required disabled={cargando} />
                </div>
              </div>
              <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
                <p className="text-purple-800 text-xs font-semibold mb-2">📋 Requisitos:</p>
                <ul className="text-purple-700 text-xs space-y-1">
                  <li><span className={nuevaContrasena.length >= 8 ? 'text-green-600' : ''}>{nuevaContrasena.length >= 8 ? '✓' : '○'} Mínimo 8 caracteres</span></li>
                  <li><span className={/[a-zA-Z]/.test(nuevaContrasena) ? 'text-green-600' : ''}>{/[a-zA-Z]/.test(nuevaContrasena) ? '✓' : '○'} Al menos una letra</span></li>
                  <li><span className={/\d/.test(nuevaContrasena) ? 'text-green-600' : ''}>{/\d/.test(nuevaContrasena) ? '✓' : '○'} Al menos un número</span></li>
                  <li><span className={nuevaContrasena === confirmarContrasena && nuevaContrasena.length > 0 ? 'text-green-600' : ''}>{nuevaContrasena === confirmarContrasena && nuevaContrasena.length > 0 ? '✓' : '○'} Contraseñas coinciden</span></li>
                </ul>
              </div>
              <button type="submit" disabled={cargando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                {cargando ? 'Restableciendo...' : 'Restablecer Contraseña'}
              </button>
            </form>
            <div className="mt-6 pt-6 border-t border-gray-200 text-center"><Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">← Volver al login</Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}
