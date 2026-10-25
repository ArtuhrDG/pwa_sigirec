import { useState, useEffect, useCallback } from 'react';
import { listarMotivos, listarTiposAporte, crearMotivo, actualizarMotivo, eliminarMotivo } from '../services/servicioAportes';
import { listarComuneros } from '../services/servicioComuneros';
import { IconoAgregar, IconoEditar, IconoEliminar, IconoCerrar, IconoBusqueda, IconoFiltroLimpiar } from '../utils/iconos';
import { useOfflineLock } from '../hooks/useOfflineLock';
import { normalizarTexto } from '../utils/validadores';

const formVacio = {
  id_tipo_aporte: '',
  //titulo: '',
  descripcion: '',
  monto_base: '',
  es_voluntario: false,
  aplica_por_medidor: false,
  exceptuados: [],
};

export default function PaginaMotivosAporte() {
  const [motivos, setMotivos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [comuneros, setComuneros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('activos');

  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });

  const [modalEliminar, setModalEliminar] = useState(null);
  const bloqueadoOffline = useOfflineLock('motivos');
  const [mostrarExcluir, setMostrarExcluir] = useState(false);
  const [busquedaComuneros, setBusquedaComuneros] = useState('');

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      const [motivosRes, tiposRes] = await Promise.all([listarMotivos(), listarTiposAporte()]);
      setMotivos(motivosRes.datos || []);
      setTipos(tiposRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const cargarComuneros = async () => {
    try {
      const res = await listarComuneros({ estado: 'activo' });
      setComuneros(res.datos || []);
    } catch { }
  };

  const abrirModalCrear = () => {
    setEditando(null);
    setForm({ ...formVacio });
    setError('');
    setMostrarExcluir(false);
    setBusquedaComuneros('');
    setModal('crear');
    if (tipos.length === 0) cargarDatos();
    cargarComuneros();
  };

  const abrirModalEditar = (motivo) => {
    setEditando(motivo);
    setForm({
      id_tipo_aporte: String(motivo.id_tipo_aporte),
      descripcion: motivo.descripcion,
      monto_base: motivo.monto_base ? String(motivo.monto_base) : '',
      es_voluntario: motivo.es_voluntario,
      aplica_por_medidor: motivo.aplica_por_medidor || false,
      // Los exceptuados vienen de los registros con estado 'exceptuado'
      exceptuados: (motivo.registros_aporte || [])
        .filter((r) => r.estado === 'exceptuado')
        .map((r) => r.id_comunero),
    });
    setError('');
    setMostrarExcluir(false);
    setBusquedaComuneros('');
    setModal('editar');
    cargarComuneros();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.id_tipo_aporte || !form.descripcion.trim()) {
      setError('Tipo de aporte y descripción son obligatorios');
      return;
    }
    try {
      setLoading(true);
      setError('');

      const payload = {
        ...form,
        exceptuados: form.exceptuados,
      };
      if (!payload.monto_base) payload.monto_base = null;

      if (modal === 'crear') {
        await crearMotivo(payload);
        setSuccess('Motivo de aporte creado exitosamente');
      } else {
        await actualizarMotivo(editando.id_motivo_aporte, payload);
        setSuccess('Motivo de aporte actualizado exitosamente');
      }
      setModal(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al guardar motivo');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!modalEliminar) return;
    try {
      setLoading(true);
      await eliminarMotivo(modalEliminar);
      setSuccess('Motivo eliminado exitosamente');
      setModalEliminar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar');
      setModalEliminar(null);
    } finally {
      setLoading(false);
    }
  };

  const toggleExcluir = (idComunero) => {
    setForm((prev) => ({
      ...prev,
      exceptuados: prev.exceptuados.includes(idComunero)
        ? prev.exceptuados.filter((id) => id !== idComunero)
        : [...prev.exceptuados, idComunero],
    }));
  };

  const comunerosFiltrados = comuneros.filter((c) => {
    if (!busquedaComuneros) return true;
    const q = normalizarTexto(busquedaComuneros);
    return (
      normalizarTexto(c.nombres).includes(q) ||
      normalizarTexto(c.apellidos).includes(q) ||
      normalizarTexto(c.cedula).includes(q)
    );
  });

  const motivosFiltrados = motivos.filter((m) => {
    if (busqueda && !normalizarTexto(m.descripcion).includes(normalizarTexto(busqueda)) && !normalizarTexto(m.tipo_aporte?.nombre_tipo_aporte).includes(normalizarTexto(busqueda))) return false;
    if (filtroTipo && String(m.id_tipo_aporte) !== filtroTipo) return false;
    
    // Filtro por estado
    const esPendiente = (m.resumen?.pendientes || 0) > 0;
    if (filtroEstado === 'activos' && !esPendiente) return false;
    if (filtroEstado === 'finalizados' && esPendiente) return false;
    
    return true;
  });

  const totalStats = {
    total: motivos.length,
    activos: motivos.filter((m) => m.estado === 'activo').length,
    recaudado: motivos.reduce((sum, m) => sum + Number(m.resumen?.monto_recaudado || 0), 0),
  };

  return (
    <div className="container mx-auto px-3 py-4">

      {bloqueadoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>Modo offline — solo consulta disponible en este módulo</span>
        </div>
      )}

      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Motivos de Aporte</h1>
          <p className="text-gray-600">Crea y administra los motivos de aporte para la comunidad</p>
        </div>
        <button type="button" onClick={abrirModalCrear} disabled={bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          <IconoAgregar size={20} /> Nuevo Motivo
        </button>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-2.5 sm:p-4 text-white">
          <p className="text-blue-100 text-xs sm:text-sm font-medium mb-1 truncate">Motivos</p>
          <p className="text-base sm:text-2xl font-bold truncate">{totalStats.total}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-2.5 sm:p-4 text-white">
          <p className="text-green-100 text-xs sm:text-sm font-medium mb-1 truncate">Activos</p>
          <p className="text-base sm:text-2xl font-bold truncate">{totalStats.activos}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-2.5 sm:p-4 text-white">
          <p className="text-purple-100 text-xs sm:text-sm font-medium mb-1 truncate">Recaudado</p>
          <p className="text-base sm:text-2xl font-bold truncate">${Number(totalStats.recaudado).toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros de Búsqueda</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setFiltroTipo('');
              setFiltroEstado('activos');
            }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Limpiar filtros"
          >
            <IconoFiltroLimpiar size={18} />
            <span>Limpiar</span>
          </button>
        </div>
        <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-thin scroll-smooth items-center snap-x md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
          <div className="min-w-[200px] md:min-w-0 flex-shrink-0 snap-start w-full relative">
            <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Buscar por descripción o tipo..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[160px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los tipos</option>
              {tipos.map((t) => <option key={t.id_tipo_aporte} value={t.id_tipo_aporte}>{t.nombre_tipo_aporte}</option>)}
            </select>
          </div>
          <div className="min-w-[160px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="activos">Solo activos (con pendientes)</option>
              <option value="finalizados">Finalizados (sin pendientes)</option>
              <option value="todos">Todos los motivos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista */}
      {loading && motivos.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : motivosFiltrados.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No hay motivos de aporte registrados</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {motivosFiltrados.map((m) => (
            <div key={m.id_motivo_aporte} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-xl font-bold text-gray-800">{m.descripcion}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${m.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{m.estado}</span>
                    <span className="px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">{m.tipo_aporte?.nombre_tipo_aporte}</span>
                    {m.es_voluntario && <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">Voluntario</span>}
                    {m.aplica_por_medidor && <span className="px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-800">Por medidor</span>}
                  </div>
                  
                  {m.tipo_aporte && <p className="text-gray-600 mb-2">{m.tipo_aporte.nombre_tipo_aporte}</p>}
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600 mb-3">
                    <p><span className="font-medium">Monto base:</span> {m.monto_base ? `$${Number(m.monto_base).toFixed(2)}` : '—'}</p>
                    {m.es_voluntario && <p><span className="font-medium">Acepta:</span> Materiales</p>}
                  </div>

                  {m.resumen && (
                    <div className="flex gap-4 text-sm flex-wrap">
                      <span className="text-green-600">Pagados: {m.resumen.pagados || 0}</span>
                      <span className="text-red-600">Pendientes: {m.resumen.pendientes || 0}</span>
                      <span className="text-orange-600">Exceptuados: {m.resumen.exceptuados || 0}</span>
                      <span className="text-blue-600">Total recaudado: ${Number(m.resumen.monto_recaudado || 0).toFixed(2)}</span>
                    </div>
                  )}
                  {m.resumen.exceptuados > 0 && (
                    <span className="text-orange-600 text-xs">({m.resumen.exceptuados} exceptuados)</span>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  {/* Solo mostrar botones si no hay pagos registrados */}
                  {(!m.resumen || m.resumen.pagados === 0) && (
                    <>
                      <button type="button" onClick={() => abrirModalEditar(m)} disabled={bloqueadoOffline} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed" title={bloqueadoOffline ? 'No disponible sin conexión' : 'Editar'}>
                        <IconoEditar size={20} />
                      </button>
                      <button type="button" onClick={() => setModalEliminar(m.id_motivo_aporte)} disabled={bloqueadoOffline} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed" title={bloqueadoOffline ? 'No disponible sin conexión' : 'Eliminar'}>
                        <IconoEliminar size={20} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">{modal === 'crear' ? 'Nuevo Motivo de Aporte' : 'Editar Motivo de Aporte'}</h2>
              <button type="button" onClick={() => setModal(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6">
              {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Aporte *</label>
                  <select required value={form.id_tipo_aporte} onChange={(e) => setForm({ ...form, id_tipo_aporte: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" disabled={modal === 'editar'}>
                    <option value="">Seleccione un tipo</option>
                    {tipos.map((t) => <option key={t.id_tipo_aporte} value={t.id_tipo_aporte}>{t.nombre_tipo_aporte}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto Base ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                    <input type="number" step="0.01" min="0" value={form.monto_base} onChange={(e) => setForm({ ...form, monto_base: e.target.value })} className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                  </div>
                </div>

                {/* 
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Título *</label>
                  <input type="text" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Ej: Cuota anual 2026" />
                </div>
                */}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descripción *</label>
                  <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Cuota anual 2026" />
                </div>

                <div className="md:col-span-2 flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.es_voluntario} onChange={(e) => setForm({ ...form, es_voluntario: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Aporte voluntario</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.aplica_por_medidor} onChange={(e) => setForm({ ...form, aplica_por_medidor: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Aplica por medidor</span>
                  </label>
                </div>

                {form.aplica_por_medidor && (
                  <div className="md:col-span-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    El cobro se calculará multiplicando el monto base por la cantidad de medidores de cada comunero.
                  </div>
                )}

                {form.es_voluntario && (
                  <div className="md:col-span-2 text-xs text-blue-600 bg-blue-50 border border-blue-200 rounded-lg p-3">
                    Los aportes voluntarios aceptan contribuciones económicas o materiales..
                  </div>
                )}
              </div>

              {/* Excluir comuneros */}
              {comuneros.length > 0 && (
                <div className="mt-6">
                  <button type="button" onClick={() => setMostrarExcluir(!mostrarExcluir)} className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900">
                    <svg className={`w-4 h-4 transition-transform ${mostrarExcluir ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    Excluir comuneros {form.exceptuados.length > 0 && `(${form.exceptuados.length})`}
                  </button>

                  {mostrarExcluir && (
                    <div className="mt-2">
                      <div className="relative mb-2">
                        <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input type="text" placeholder="Buscar comunero..." value={busquedaComuneros} onChange={(e) => setBusquedaComuneros(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-2">
                        {comunerosFiltrados.length === 0 ? (
                          <p className="text-gray-400 text-sm text-center py-4">No se encontraron comuneros</p>
                        ) : (
                          comunerosFiltrados.map((c) => (
                            <label key={c.id_comunero} className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-50 rounded cursor-pointer">
                              <input type="checkbox" checked={form.exceptuados.includes(c.id_comunero)} onChange={() => toggleExcluir(c.id_comunero)} className="rounded text-blue-600" />
                              <span className="text-sm">{c.nombres} {c.apellidos} - {c.cedula}{c.sector ? ` [${c.sector.nombre_sector}]` : ''}</span>
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">Cancelar</button>
                <button type="submit" disabled={loading || bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                  {loading ? 'Guardando...' : modal === 'crear' ? 'Crear Motivo' : 'Actualizar Motivo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {modalEliminar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Confirmar Eliminación</h2>
            <p className="text-gray-600 mb-6">¿Está seguro que desea eliminar este motivo? No se puede eliminar si ya tiene pagos registrados.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setModalEliminar(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">Cancelar</button>
              <button type="button" onClick={handleEliminar} disabled={loading || bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                {loading ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
