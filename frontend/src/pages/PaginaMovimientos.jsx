import { useState, useEffect, useCallback } from 'react';
import { listarMovimientos, listarTiposMovimiento, obtenerResumen, crearMovimiento, actualizarMovimiento, eliminarMovimiento } from '../services/servicioMovimientos';
import syncQueueService from '../services/syncQueueService';
import useNetworkStatus from '../hooks/useNetworkStatus';
import { IconoAgregar, IconoEditar, IconoEliminar, IconoCerrar } from '../utils/iconos';

const formVacio = {
  id_tipo_movimiento: '',
  monto: '',
  detalle: '',
  fecha_movimiento: new Date().toISOString().split('T')[0],
};

export default function PaginaMovimientos() {
  const { isOnline, pendientes } = useNetworkStatus();
  const [movimientos, setMovimientos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modoOffline, setModoOffline] = useState(false);

  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('');
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });
  const [naturalezaMov, setNaturalezaMov] = useState('I');

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setModoOffline(false);
      const params = {};
      if (filtroTipo) params.tipo = filtroTipo;
      if (filtroFechaDesde) params.fecha_desde = filtroFechaDesde;
      if (filtroFechaHasta) params.fecha_hasta = filtroFechaHasta;
      if (busqueda) params.busqueda = busqueda;

      const [movRes, resumenRes, tiposRes] = await Promise.all([
        listarMovimientos(params), obtenerResumen(), listarTiposMovimiento(),
      ]);
      setMovimientos(movRes.datos || []);
      setResumen(resumenRes.datos);
      setTipos(tiposRes.datos || []);
    } catch (err) {
      if (!navigator.onLine) {
        setModoOffline(true);
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar datos');
      }
    } finally {
      setLoading(false);
    }
  }, [filtroTipo, filtroFechaDesde, filtroFechaHasta, busqueda]);

  useEffect(() => {
    const timeout = setTimeout(() => cargarDatos(), 500);
    return () => clearTimeout(timeout);
  }, [busqueda]);

  useEffect(() => { cargarDatos(); }, [filtroTipo, filtroFechaDesde, filtroFechaHasta, cargarDatos]);

  const abrirModalCrear = (naturaleza) => {
    setNaturalezaMov(naturaleza);
    setEditando(null);
    setForm({ ...formVacio });
    setError('');
    setModal('crear');
  };

  useEffect(() => {
    const intervalo = setInterval(() => cargarDatos(), 30000);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  const tiposFiltrados = tipos.filter((t) => t.naturaleza === naturalezaMov);

  const abrirModalEditar = (mov) => {
    setNaturalezaMov(mov.tipo_movimiento?.naturaleza === 'I' ? 'I' : 'E');
    setEditando(mov);
    setForm({
      id_tipo_movimiento: mov.id_tipo_movimiento || '',
      monto: mov.monto?.toString() || '',
      detalle: mov.detalle || '',
      fecha_movimiento: mov.fecha_movimiento?.split('T')[0] || new Date().toISOString().split('T')[0],
    });
    setError('');
    setModal('crear');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!navigator.onLine) {
      const accion = editando ? 'PUT' : 'POST';
      const url = editando ? `/movimientos/${editando.id_movimiento}` : '/movimientos';
      await syncQueueService.encolar({ accion, modulo: 'movimientos', url, datos: form });
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setModal(null);
      setEditando(null);
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      setLoading(true);
      setError('');
      if (editando) {
        await actualizarMovimiento(editando.id_movimiento, form);
        setSuccess('Movimiento actualizado exitosamente');
      } else {
        await crearMovimiento(form);
        setSuccess('Movimiento registrado exitosamente');
      }
      setModal(null);
      setEditando(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Está seguro de eliminar este movimiento?')) return;
    if (!navigator.onLine) {
      await syncQueueService.encolar({ accion: 'DELETE', modulo: 'movimientos', url: `/movimientos/${id}`, datos: {} });
      setMovimientos((prev) => prev.filter((m) => m.id_movimiento !== id));
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      await eliminarMovimiento(id);
      setSuccess('Movimiento eliminado exitosamente');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar');
    }
  };

  const tipoMovLabel = (n) => n.naturaleza === 'I' ? 'Ingreso' : 'Egreso';

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Ingresos y Gastos</h1>
          <p className="text-gray-600">Registra y administra los movimientos económicos de la comunidad</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => abrirModalCrear('I')} className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-colors">
            <IconoAgregar size={20} /> Nuevo Ingreso
          </button>
          <button onClick={() => abrirModalCrear('E')} className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-colors">
            <IconoAgregar size={20} /> Nuevo Gasto
          </button>
        </div>
      </div>

      {modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-center gap-3">
          <div className="text-amber-700 font-medium">Modo sin conexión</div>
          <div className="flex-1 text-sm text-amber-700">
            Los movimientos se guardarán localmente. {pendientes > 0 && `(${pendientes} operaciones pendientes)`}
          </div>
          <button onClick={cargarDatos} className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-lg text-sm transition-colors">Reintentar</button>
        </div>
      )}

      {!isOnline && !modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 text-amber-700 text-sm">
          Sin conexión a internet. Los movimientos se guardarán localmente.
        </div>
      )}

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      {resumen && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-green-100 text-sm font-medium mb-1">Total Ingresos</p>
            <p className="text-2xl font-bold">${resumen.total_ingresos.toFixed(2)}</p>
          </div>
          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-red-100 text-sm font-medium mb-1">Total Gastos</p>
            <p className="text-2xl font-bold">${resumen.total_gastos.toFixed(2)}</p>
          </div>
          <div className={`bg-gradient-to-br rounded-lg shadow-md p-4 text-white ${resumen.saldo >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'}`}>
            <p className="text-opacity-90 text-sm font-medium mb-1">Saldo</p>
            <p className="text-2xl font-bold">${resumen.saldo.toFixed(2)}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input type="text" placeholder="Buscar por detalle..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
          <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
            <option value="">Todos los tipos</option>
            <option value="ingreso">Ingresos</option>
            <option value="egreso">Egresos</option>
          </select>
          <input type="date" value={filtroFechaDesde} onChange={(e) => setFiltroFechaDesde(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Fecha desde" />
          <input type="date" value={filtroFechaHasta} onChange={(e) => setFiltroFechaHasta(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Fecha hasta" />
        </div>
      </div>

      {loading && movimientos.length === 0 ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : movimientos.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay movimientos registrados</p></div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Detalle</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {movimientos.map((m) => (
                <tr key={m.id_movimiento} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(m.fecha_movimiento).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${m.tipo_movimiento?.naturaleza === 'I' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {m.tipo_movimiento?.nombre_tipo_movimiento || tipoMovLabel(m.tipo_movimiento)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{m.detalle || '-'}</td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${m.tipo_movimiento?.naturaleza === 'I' ? 'text-green-600' : 'text-red-600'}`}>
                    {m.tipo_movimiento?.naturaleza === 'I' ? '+' : '-'}${Number(m.monto).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center space-x-1">
                    <button onClick={() => abrirModalEditar(m)} className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar">
                      <IconoEditar size={18} />
                    </button>
                    <button onClick={() => handleEliminar(m.id_movimiento)} className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors" title="Eliminar">
                      <IconoEliminar size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal === 'crear' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">{editando ? 'Editar' : 'Nuevo'} {naturalezaMov === 'I' ? 'Ingreso' : 'Gasto'}</h2>
              <button onClick={() => { setModal(null); setEditando(null); }} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de {naturalezaMov === 'I' ? 'Ingreso' : 'Gasto'} *</label>
                  <select required value={form.id_tipo_movimiento} onChange={(e) => setForm({ ...form, id_tipo_movimiento: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un tipo</option>
                    {tiposFiltrados.map((t) => <option key={t.id_tipo_movimiento} value={t.id_tipo_movimiento}>{t.nombre_tipo_movimiento}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Detalle</label>
                  <textarea value={form.detalle} onChange={(e) => setForm({ ...form, detalle: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Detalle del movimiento" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                  <input type="date" value={form.fecha_movimiento} onChange={(e) => setForm({ ...form, fecha_movimiento: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => { setModal(null); setEditando(null); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Guardando...' : editando ? 'Actualizar' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
