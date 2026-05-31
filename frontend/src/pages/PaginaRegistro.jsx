// =============================================================================
// Página de Registro - SIGIREC (HU-001)
// =============================================================================

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import servicioRegistro from '../services/servicioRegistro';
import IndicadorRequisitos from '../components/IndicadorRequisitos';
import BarraFortalezaContrasena from '../components/BarraFortalezaContrasena';
import { obtenerRequisitosUsuario, obtenerRequisitosContrasena, esUsuarioValido, esContrasenaValida } from '../utils/validadores';

export default function PaginaRegistro() {
  const [cedula, setCedula] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [comuneroVerificado, setComuneroVerificado] = useState(null);
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [mostrarValidacionUsuario, setMostrarValidacionUsuario] = useState(false);
  const [mostrarValidacionContrasena, setMostrarValidacionContrasena] = useState(false);

  const navegar = useNavigate();

  const manejarVerificarCedula = async (e) => {
    e.preventDefault();
    if (!cedula.trim()) return;
    setError(''); setExito(''); setVerificando(true);
    try {
      const resultado = await servicioRegistro.verificarComunero(cedula);
      if (resultado.existe) {
        setComuneroVerificado(resultado.comunero);
        setExito(`¡Bienvenido ${resultado.comunero.nombres} ${resultado.comunero.apellidos}! Ahora puedes crear tu usuario.`);
      } else {
        setError(resultado.mensaje || 'No se encontró un comunero con esta cédula.');
        setComuneroVerificado(null);
      }
    } catch (err) {
      setError(err.message); setComuneroVerificado(null);
    } finally { setVerificando(false); }
  };

  const manejarRegistro = async (e) => {
    e.preventDefault();
    if (!nombreUsuario.trim() || !contrasena || !confirmarContrasena) return;
    setError(''); setExito(''); setRegistrando(true);
    try {
      await servicioRegistro.registrarUsuario({
        cedula, nombre_usuario: nombreUsuario.trim(), contrasena, confirmar_contrasena: confirmarContrasena,
      });
      setExito('¡Usuario registrado exitosamente! Serás redirigido al login en 3 segundos...');
      setTimeout(() => navegar('/login'), 3000);
    } catch (err) {
      setError(err.message);
    } finally { setRegistrando(false); }
  };

  const reiniciar = () => {
    setCedula(''); setComuneroVerificado(null); setNombreUsuario('');
    setContrasena(''); setConfirmarContrasena(''); setError(''); setExito('');
  };

  return (
    <div className="min-h-screen flex">
      {/* Panel izquierdo */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900 via-purple-700 to-purple-900 relative overflow-hidden">
        <div className="relative z-10 flex flex-col justify-center items-center w-full px-12 text-white">
          <div className="mb-8">
            <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center shadow-2xl">
              <svg className="w-20 h-20 text-purple-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
          </div>
          <h1 className="text-5xl font-bold text-center mb-4">Registro</h1>
          <p className="text-xl text-center text-purple-200 max-w-md">Crea tu usuario en SIGIREC</p>
          <div className="mt-12">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 max-w-md">
              <h3 className="text-lg font-semibold mb-3">Requisitos:</h3>
              <ul className="space-y-2 text-purple-100">
                <li className="flex items-start"><svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>Debes ser un comunero registrado</li>
                <li className="flex items-start"><svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>Tu cédula debe estar activa</li>
                <li className="flex items-start"><svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>No debes tener un usuario previo</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Panel derecho - Formulario */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-purple-700 rounded-full flex items-center justify-center shadow-lg mb-4">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-purple-900">Crear Usuario</h1>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">{!comuneroVerificado ? 'Verificar Identidad' : 'Crear Usuario'}</h2>
            <p className="text-gray-600">{!comuneroVerificado ? 'Ingresa tu cédula para verificar que eres comunero' : 'Completa los datos para crear tu usuario'}</p>
          </div>

          {/* Mensajes */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg shadow-md">
              <div className="flex items-start justify-between">
                <div className="flex items-start"><svg className="w-5 h-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg><p className="text-red-800 text-sm">{error}</p></div>
                <button type="button" onClick={() => setError('')} className="text-red-400 hover:text-red-600 ml-4 flex-shrink-0"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg></button>
              </div>
            </div>
          )}
          {exito && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-lg shadow-md">
              <p className="text-green-800 text-sm">{exito}</p>
            </div>
          )}

          {/* Paso 1: Verificar cédula */}
          {!comuneroVerificado && (
            <form onSubmit={manejarVerificarCedula} className="space-y-6" id="formulario-verificar-cedula">
              <div>
                <label htmlFor="cedula" className="block text-sm font-medium text-gray-700 mb-2">Número de Cédula <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg></div>
                  <input type="text" id="cedula" value={cedula} onChange={(e) => setCedula(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" placeholder="Ej: 1234567890" disabled={verificando} required pattern="[0-9]{10}" title="La cédula debe tener 10 dígitos" />
                </div>
                <p className="mt-1 text-xs text-gray-500">Ingresa tu cédula sin guiones ni espacios</p>
              </div>
              <button type="submit" disabled={verificando} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                {verificando ? (<span className="flex items-center justify-center"><svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>Verificando...</span>) : 'Verificar Cédula'}
              </button>
            </form>
          )}

          {/* Paso 2: Crear usuario */}
          {comuneroVerificado && (
            <form onSubmit={manejarRegistro} className="space-y-6" id="formulario-registro">
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-purple-900 mb-3">Información del Comunero</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-gray-600">Cédula:</span><span className="font-medium text-gray-900">{comuneroVerificado.cedula}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">Nombre:</span><span className="font-medium text-gray-900">{comuneroVerificado.nombres} {comuneroVerificado.apellidos}</span></div>
                </div>
                <button type="button" onClick={reiniciar} className="mt-3 text-xs text-purple-700 hover:text-purple-800 font-medium hover:underline">¿No eres tú? Verificar otra cédula</button>
              </div>

              {/* Nombre de usuario */}
              <div>
                <label htmlFor="nombre_usuario_reg" className="block text-sm font-medium text-gray-700 mb-2">Nombre de Usuario <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg></div>
                  <input type="text" id="nombre_usuario_reg" value={nombreUsuario} onChange={(e) => { setNombreUsuario(e.target.value.toLowerCase()); setMostrarValidacionUsuario(true); }} onFocus={() => setMostrarValidacionUsuario(true)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" placeholder="juan.perez" disabled={registrando} required />
                </div>
                {mostrarValidacionUsuario && nombreUsuario && <IndicadorRequisitos requisitos={obtenerRequisitosUsuario(nombreUsuario)} titulo="Requisitos del nombre de usuario:" />}
              </div>

              {/* Contraseña */}
              <div>
                <label htmlFor="contrasena_reg" className="block text-sm font-medium text-gray-700 mb-2">Contraseña <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg></div>
                  <input type={mostrarContrasena ? 'text' : 'password'} id="contrasena_reg" value={contrasena} onChange={(e) => { setContrasena(e.target.value); setMostrarValidacionContrasena(true); }} onFocus={() => setMostrarValidacionContrasena(true)} className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" placeholder="••••••••" disabled={registrando} required />
                  <button type="button" onClick={() => setMostrarContrasena(!mostrarContrasena)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mostrarContrasena ? "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" : "M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"} /></svg>
                  </button>
                </div>
                {mostrarValidacionContrasena && contrasena && <BarraFortalezaContrasena contrasena={contrasena} />}
                {mostrarValidacionContrasena && contrasena && <IndicadorRequisitos requisitos={obtenerRequisitosContrasena(contrasena)} titulo="Requisitos de seguridad:" />}
              </div>

              {/* Confirmar contraseña */}
              <div>
                <label htmlFor="confirmar_contrasena" className="block text-sm font-medium text-gray-700 mb-2">Confirmar Contraseña <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                  <input type="password" id="confirmar_contrasena" value={confirmarContrasena} onChange={(e) => setConfirmarContrasena(e.target.value)} className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" placeholder="••••••••" disabled={registrando} required />
                </div>
                {contrasena && confirmarContrasena && contrasena !== confirmarContrasena && <p className="mt-1 text-xs text-red-600">Las contraseñas no coinciden</p>}
              </div>

              <button type="submit" disabled={registrando || contrasena !== confirmarContrasena || !esUsuarioValido(nombreUsuario) || !esContrasenaValida(contrasena)} className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                {registrando ? (<span className="flex items-center justify-center"><svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>Registrando...</span>) : 'Crear Usuario'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <span className="text-gray-600 text-sm">¿Ya tienes cuenta? </span>
            <Link to="/login" className="text-purple-700 hover:text-purple-800 text-sm font-medium hover:underline">Inicia sesión aquí</Link>
          </div>
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-xs text-gray-500">© 2025 SIGIREC. Todos los derechos reservados.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
