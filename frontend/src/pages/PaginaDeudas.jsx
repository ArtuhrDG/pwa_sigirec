import { useState, useEffect, useCallback } from 'react';
import { listarDeudas, listarTiposDeuda, crearDeuda, crearDeudaMasiva, actualizarDeuda, eliminarDeuda, pagarDeuda } from '../services/servicioDeudas';
import { listarComuneros } from '../services/servicioComuneros';
import useAuthStore from '../context/authStore';
import syncQueueService from '../services/syncQueueService';
import useNetworkStatus from '../hooks/useNetworkStatus';
import { IconoAgregar, IconoBusqueda, IconoCheck, IconoEditar, IconoEliminar, IconoCerrar } from '../utils/iconos';

export default function PaginaDeudas() {
  const usuario = useAuthStore((s) => s.usuario);
  const tieneCargo = useAuthStore((s) => s.tieneCargo);
  const { isOnline, pendientes } = useNetworkStatus();
  const esSecretario = tieneCargo('secretario');
  const [deudas, setDeudas] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modoOffline, setModoOffline] = useState(false);

  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(null);
  const [form, setForm] = useState({ id_tipo_deuda: '', ids_comuneros: [], monto_total: '', motivo: '', fecha_deuda: new Date().toISOString().split('T')[0] });
  const [comuneros, setComuneros] = useState([]);
  const [busquedaComuneros, setBusquedaComuneros] = useState('');

  useEffect(() => {
    const intervalo = setInterval(() => cargarDatos(), 30000);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setModoOffline(false);
      const params = {};
      if (filtroEstado) params.estado = filtroEstado;
      if (filtroTipo) params.id_tipo_deuda = filtroTipo;
      if (busqueda) params.busqueda = busqueda;
      const [deudasRes, tiposRes] = await Promise.all([listarDeudas(params), listarTiposDeuda()]);
      setDeudas(deudasRes.datos || []);
      setTipos(tiposRes.datos || []);
    } catch (err) {
      if (!navigator.onLine) {
        setModoOffline(true);
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar deudas');
      }
    } finally {
      setLoading(false);
    }
  }, [filtroEstado, filtroTipo, busqueda]);

  useEffect(() => {
    const timeout = setTimeout(() => cargarDatos(), 500);
    return () => clearTimeout(timeout);
  }, [busqueda]);

  useEffect(() => { cargarDatos(); }, [filtroEstado, filtroTipo, cargarDatos]);

  const abrirModalCrear = async () => {
    setForm({ id_tipo_deuda: '', ids_comuneros: [], monto_total: '', motivo: '', fecha_deuda: new Date().toISOString().split('T')[0] });
    setError('');
    setBusquedaComuneros('');
    setModalCrear(true);
    try {
      const res = await listarComuneros({ estado: 'activo' });
      setComuneros(res.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar comuneros');
    }
    const resTipos = await listarTiposDeuda();
    setTipos(resTipos.datos || []);
    if (resTipos.datos?.length === 1) {
      setForm((prev) => ({ ...prev, id_tipo_deuda: String(resTipos.datos[0].id_tipo_deuda) }));
    }
  };

  const toggleComunero = (id) => {
    setForm((prev) => ({
      ...prev,
      ids_comuneros: prev.ids_comuneros.includes(id)
        ? prev.ids_comuneros.filter((i) => i !== id)
        : [...prev.ids_comuneros, id],
    }));
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!form.id_tipo_deuda || !form.ids_comuneros.length || !form.monto_total) {
      setError('Tipo de deuda, comunero(s) y monto son obligatorios');
      return;
    }

    const payload = {
      ...form,
      ids_comuneros: form.ids_comuneros,
    };

    if (!navigator.onLine) {
      await syncQueueService.encolar({ accion: 'POST', modulo: 'deudas', url: '/deudas/masivo', datos: payload });
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setModalCrear(false);
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      setLoading(true);
      if (form.ids_comuneros.length === 1) {
        await crearDeuda({ ...form, id_comunero: form.ids_comuneros[0] });
      } else {
        await crearDeudaMasiva(payload);
      }
      setSuccess('Deuda(s) registrada(s) exitosamente');
      setModalCrear(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al crear deuda');
    } finally {
      setLoading(false);
    }
  };

  const abrirModalEditar = (deuda) => {
    setModalEditar(deuda);
    setForm({ id_tipo_deuda: String(deuda.id_tipo_deuda || ''), ids_comuneros: [String(deuda.id_comunero)], monto_total: String(deuda.monto_total), motivo: deuda.motivo || '', fecha_deuda: deuda.fecha_deuda ? deuda.fecha_deuda.split('T')[0] : new Date().toISOString().split('T')[0] });
    setError('');
  };

  const handleActualizar = async (e) => {
    e.preventDefault();
    if (!form.id_tipo_deuda || !form.monto_total) { setError('Tipo de deuda y monto son obligatorios'); return; }
    try {
      setLoading(true); setError('');
      await actualizarDeuda(modalEditar.id_deuda, { id_tipo_deuda: form.id_tipo_deuda, monto_total: form.monto_total, motivo: form.motivo, fecha_deuda: form.fecha_deuda });
      setSuccess('Deuda actualizada exitosamente');
      setModalEditar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar');
    } finally { setLoading(false); }
  };

  const handleEliminarDeuda = async (id) => {
    if (!confirm('¿Está seguro de eliminar esta deuda pendiente?')) return;
    try {
      setLoading(true);
      await eliminarDeuda(id);
      setSuccess('Deuda eliminada exitosamente');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar');
    } finally { setLoading(false); }
  };

  const handlePagar = async (id) => {
    if (!navigator.onLine) {
      await syncQueueService.encolar({ accion: 'PATCH', modulo: 'deudas', url: `/deudas/${id}/pagar`, datos: {} });
      setDeudas((prev) => prev.map((d) => d.id_deuda === id ? { ...d, estado: 'pagada' } : d));
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      setLoading(true);
      await pagarDeuda(id);
      setSuccess('Deuda pagada exitosamente');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al pagar deuda');
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    pendientes: deudas.filter((d) => d.estado === 'pendiente').reduce((s, d) => s + Number(d.monto_total), 0),
    pagadas: deudas.filter((d) => d.estado === 'pagada').reduce((s, d) => s + Number(d.monto_total), 0),
    cantidadPendientes: deudas.filter((d) => d.estado === 'pendiente').length,
    cantidadPagadas: deudas.filter((d) => d.estado === 'pagada').length,
  };

  const comunerosFiltrados = comuneros.filter((c) => {
    if (!busquedaComuneros) return true;
    const q = busquedaComuneros.toLowerCase();
    return c.nombres?.toLowerCase().includes(q) || c.apellidos?.toLowerCase().includes(q) || c.cedula?.includes(q);
  });

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestión de Deudas</h1>
          <p className="text-gray-600">Registra y administra las deudas de los comuneros</p>
        </div>
        <button onClick={abrirModalCrear} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-colors">
          <IconoAgregar size={20} /> Nueva Deuda
        </button>
      </div>

      {modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-center gap-3">
          <div className="text-amber-700 font-medium">Modo sin conexión</div>
          <div className="flex-1 text-sm text-amber-700">
            Las acciones se guardarán localmente. {pendientes > 0 && `(${pendientes} operaciones pendientes)`}
          </div>
          <button onClick={cargarDatos} className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-lg text-sm transition-colors">Reintentar</button>
        </div>
      )}

      {!isOnline && !modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 text-amber-700 text-sm">
          Sin conexión a internet. Las acciones se guardarán localmente.
        </div>
      )}

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-red-100 text-sm font-medium mb-1">Total Pendiente</p>
          <p className="text-2xl font-bold">${stats.pendientes.toFixed(2)}</p>
          <p className="text-red-100 text-sm">{stats.cantidadPendientes} deudas</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-green-100 text-sm font-medium mb-1">Total Pagado</p>
          <p className="text-2xl font-bold">${stats.pagadas.toFixed(2)}</p>
          <p className="text-green-100 text-sm">{stats.cantidadPagadas} deudas</p>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-blue-100 text-sm font-medium mb-1">Total Deudas</p>
          <p className="text-2xl font-bold">{deudas.length}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-purple-100 text-sm font-medium mb-1">Pendientes</p>
          <p className="text-2xl font-bold">{stats.cantidadPendientes}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input type="text" placeholder="Buscar por nombre o cédula..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="pagada">Pagadas</option>
          </select>
          {!esSecretario && (
            <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm">
              <option value="">Todos los tipos</option>
              {tipos.map((t) => <option key={t.id_tipo_deuda} value={t.id_tipo_deuda}>{t.nombre_tipo_deuda}</option>)}
            </select>
          )}
        </div>
      </div>

      {loading && deudas.length === 0 ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : deudas.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay deudas registradas</p></div>
      ) : (
        <div className="grid gap-4">
          {deudas.map((d) => (
            <div key={d.id_deuda} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-lg font-bold text-gray-800">{d.comunero?.nombres} {d.comunero?.apellidos}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${d.estado === 'pendiente' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                      {d.estado}
                    </span>
                    {d.tipo_deuda && <span className="px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">{d.tipo_deuda.nombre_tipo_deuda}</span>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600">
                    <p><span className="font-medium">Monto:</span> ${Number(d.monto_total).toFixed(2)}</p>
                    <p><span className="font-medium">Sector:</span> {d.comunero?.sector?.nombre_sector}</p>
                    <p><span className="font-medium">Cédula:</span> {d.comunero?.cedula}</p>
                    {d.motivo && <p><span className="font-medium">Motivo:</span> {d.motivo}</p>}
                    {d.fecha_deuda && <p><span className="font-medium">Fecha:</span> {new Date(d.fecha_deuda).toLocaleDateString()}</p>}
                  </div>
                </div>
                  <div className="flex gap-2 ml-4">
                    {d.estado === 'pendiente' && (
                      <>
                        <button onClick={() => abrirModalEditar(d)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Editar"><IconoEditar size={18} /></button>
                        <button onClick={() => handleEliminarDeuda(d.id_deuda)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar"><IconoEliminar size={18} /></button>
                        <button onClick={() => handlePagar(d.id_deuda)} className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1">
                          <IconoCheck size={16} /> Pagar
                        </button>
                      </>
                    )}
                  </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalCrear && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Nueva Deuda</h2>
              <button onClick={() => setModalCrear(false)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleCrear} className="p-6">
              {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Comunero(s) *</label>
                  <div className="relative mb-2">
                    <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="text" placeholder="Buscar comunero..." value={busquedaComuneros} onChange={(e) => setBusquedaComuneros(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg">
                    {comunerosFiltrados.length === 0 ? (
                      <p className="text-gray-400 text-sm text-center py-4">No se encontraron comuneros</p>
                    ) : (
                      comunerosFiltrados.map((c) => (
                        <label key={c.id_comunero} className={`flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer ${form.ids_comuneros.includes(String(c.id_comunero)) ? 'bg-blue-50' : ''}`}>
                          <input type="checkbox" checked={form.ids_comuneros.includes(String(c.id_comunero))} onChange={() => toggleComunero(String(c.id_comunero))} className="rounded text-blue-600" />
                          <span className="text-sm">{c.nombres} {c.apellidos} - {c.cedula}{c.sector ? ` [${c.sector.nombre_sector}]` : ''}</span>
                        </label>
                      ))
                    )}
                  </div>
                  {form.ids_comuneros.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">{form.ids_comuneros.length} comunero(s) seleccionado(s)</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Deuda *</label>
                  {esSecretario && tipos.length === 1 ? (
                    <input type="text" value={tipos[0]?.nombre_tipo_deuda || 'Inasistencia a reuniones'} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                  ) : (
                    <select required value={form.id_tipo_deuda} onChange={(e) => setForm({ ...form, id_tipo_deuda: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un tipo</option>
                      {tipos.map((t) => <option key={t.id_tipo_deuda} value={t.id_tipo_deuda}>{t.nombre_tipo_deuda}</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto_total} onChange={(e) => setForm({ ...form, monto_total: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de la deuda</label>
                  <input type="date" value={form.fecha_deuda} onChange={(e) => setForm({ ...form, fecha_deuda: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Motivo</label>
                  <textarea value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Motivo de la deuda" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModalCrear(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Creando...' : form.ids_comuneros.length > 1 ? 'Crear Deudas' : 'Crear Deuda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalEditar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Editar Deuda</h2>
              <button onClick={() => setModalEditar(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleActualizar} className="p-6">
              {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Comunero</label>
                  <input type="text" value={`${modalEditar.comunero?.nombres || ''} ${modalEditar.comunero?.apellidos || ''}`} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Deuda *</label>
                  <select required value={form.id_tipo_deuda} onChange={(e) => setForm({ ...form, id_tipo_deuda: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un tipo</option>
                    {tipos.map((t) => <option key={t.id_tipo_deuda} value={t.id_tipo_deuda}>{t.nombre_tipo_deuda}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto_total} onChange={(e) => setForm({ ...form, monto_total: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                  <input type="date" value={form.fecha_deuda} onChange={(e) => setForm({ ...form, fecha_deuda: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Motivo</label>
                  <textarea value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModalEditar(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Guardando...' : 'Actualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
