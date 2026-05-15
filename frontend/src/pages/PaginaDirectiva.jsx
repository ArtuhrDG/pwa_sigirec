import { useState, useEffect } from 'react';
import { obtenerDirectiva, listarCandidatos, reemplazarMiembro, cambioCompleto, cerrarPeriodo, listarHistorialPeriodos } from '../services/servicioDirectiva';
import { IconoCerrar } from '../utils/iconos';

export default function PaginaDirectiva() {
  const [directiva, setDirectiva] = useState(null);
  const [candidatos, setCandidatos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalReemplazar, setModalReemplazar] = useState(null);
  const [nuevoId, setNuevoId] = useState('');
  const [motivo, setMotivo] = useState('');

  const [modalCambioCompleto, setModalCambioCompleto] = useState(false);
  const [nuevosCargos, setNuevosCargos] = useState([
    { cargo: 'presidente', id_usuario: '' },
    { cargo: 'tesorero', id_usuario: '' },
    { cargo: 'secretario', id_usuario: '' },
  ]);

  const [modalCerrar, setModalCerrar] = useState(false);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [dirRes, canRes, histRes] = await Promise.all([obtenerDirectiva(), listarCandidatos(), listarHistorialPeriodos()]);
      setDirectiva(dirRes.datos);
      setCandidatos(canRes.datos || []);
      setHistorial(histRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const handleReemplazar = async () => {
    try {
      setLoading(true);
      const res = await reemplazarMiembro({ id_directiva: modalReemplazar.id_directiva, id_usuario: nuevoId, motivo });
      setSuccess(res.mensaje);
      setModalReemplazar(null);
      setNuevoId('');
      setMotivo('');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al reemplazar');
    } finally {
      setLoading(false);
    }
  };

  const handleCambioCompleto = async () => {
    try {
      setLoading(true);
      const completos = nuevosCargos.filter((c) => c.id_usuario);
      const res = await cambioCompleto(completos);
      setSuccess(res.mensaje);
      setModalCambioCompleto(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cambiar directiva');
    } finally {
      setLoading(false);
    }
  };

  const handleCerrarPeriodo = async () => {
    try {
      setLoading(true);
      const res = await cerrarPeriodo();
      setSuccess(res.mensaje);
      setModalCerrar(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cerrar periodo');
    } finally {
      setLoading(false);
    }
  };

  const miembrosConCargo = [
    { label: 'Presidente', cargo: 'presidente', color: 'bg-blue-100 text-blue-800', data: directiva?.presidente },
    { label: 'Tesorero', cargo: 'tesorero', color: 'bg-green-100 text-green-800', data: directiva?.tesorero },
    { label: 'Secretario', cargo: 'secretario', color: 'bg-purple-100 text-purple-800', data: directiva?.secretario },
  ];

  const vocales = directiva?.vocales || [];

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestión de Directiva</h1>
          <p className="text-gray-600">Periodo {directiva?.periodo || 'Actual'} - {directiva?.estado}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setModalCambioCompleto(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">
            Cambio Completo
          </button>
          <button onClick={() => setModalCerrar(true)} className="bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">
            Cerrar Periodo
          </button>
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {miembrosConCargo.map((mc) => (
          <div key={mc.cargo} className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">{mc.label}</h3>
            {mc.data ? (
              <div>
                <p className="font-medium text-gray-900">{mc.data.usuario?.comunero?.nombres} {mc.data.usuario?.comunero?.apellidos}</p>
                <p className="text-sm text-gray-500">@{mc.data.usuario?.nombre_usuario}</p>
                <button
                  onClick={() => { setModalReemplazar(mc.data); setNuevoId(''); setMotivo(''); }}
                  className="mt-3 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Reemplazar
                </button>
              </div>
            ) : (
              <p className="text-gray-400 italic">Vacante</p>
            )}
          </div>
        ))}
      </div>

      {vocales.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Vocales ({vocales.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vocales.map((v, i) => (
              <div key={v.id_directiva} className="flex justify-between items-center bg-gray-50 rounded-lg p-4">
                <div>
                  <p className="font-medium text-gray-900">{v.usuario?.comunero?.nombres} {v.usuario?.comunero?.apellidos}</p>
                  <p className="text-sm text-gray-500">@{v.usuario?.nombre_usuario} - Sector: {v.usuario?.comunero?.sector?.nombre_sector}</p>
                </div>
                <button onClick={() => { setModalReemplazar(v); setNuevoId(''); setMotivo(''); }} className="text-sm text-blue-600 hover:text-blue-800">
                  Reemplazar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Historial de Periodos</h3>
        {historial.length === 0 ? (
          <p className="text-gray-500">No hay periodos anteriores</p>
        ) : (
          <div className="space-y-2">
            {historial.map((p) => (
              <div key={p.id_periodo_gestion} className="flex justify-between items-center py-2 border-b last:border-0">
                <div>
                  <p className="font-medium text-gray-800">Periodo {p.anio}</p>
                  <p className="text-sm text-gray-500">{new Date(p.fecha_inicio).toLocaleDateString()} - {new Date(p.fecha_fin).toLocaleDateString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${p.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                  {p.estado}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalReemplazar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Reemplazar {modalReemplazar.cargo}</h2>
              <button onClick={() => setModalReemplazar(null)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nuevo miembro *</label>
                <select value={nuevoId} onChange={(e) => setNuevoId(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleccione un usuario</option>
                  {candidatos.map((u) => (
                    <option key={u.id_usuario} value={u.id_usuario}>
                      {u.comunero?.nombres} {u.comunero?.apellidos} (@{u.nombre_usuario})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motivo</label>
                <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Renuncia voluntaria" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalReemplazar(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleReemplazar} disabled={loading || !nuevoId} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Reemplazar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalCambioCompleto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Cambio Completo de Directiva</h2>
              <button onClick={() => setModalCambioCompleto(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-sm text-orange-600 mb-4">Solo disponible en diciembre. Los cargos actuales serán desactivados.</p>
            <div className="space-y-4">
              {nuevosCargos.map((nc, idx) => (
                <div key={nc.cargo}>
                  <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                  <select value={nc.id_usuario} onChange={(e) => { const updated = [...nuevosCargos]; updated[idx] = { ...updated[idx], id_usuario: e.target.value }; setNuevosCargos(updated); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un usuario</option>
                    {candidatos.map((u) => (
                      <option key={u.id_usuario} value={u.id_usuario}>
                        {u.comunero?.nombres} {u.comunero?.apellidos} (@{u.nombre_usuario})
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalCambioCompleto(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleCambioCompleto} disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Realizar Cambio'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalCerrar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Cerrar Periodo</h2>
            <p className="text-gray-600 mb-2">¿Está seguro de cerrar el periodo actual?</p>
            <p className="text-sm text-orange-600 mb-4">Se creará un nuevo periodo y el saldo actual pasará como ingreso inicial.</p>
            <div className="flex gap-3">
              <button onClick={() => setModalCerrar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleCerrarPeriodo} disabled={loading} className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Cerrando...' : 'Cerrar Periodo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
