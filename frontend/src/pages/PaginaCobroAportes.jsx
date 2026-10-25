import { useState, useEffect, useCallback } from 'react';
import useAuthStore from '../context/authStore';
import useOfflineStore from '../context/offlineStore';
import { listarPendientes, registrarPagoAporte, exceptuarRegistro } from '../services/servicioAportes';
import syncQueueService from '../services/syncQueueService';
import cacheService from '../services/cacheService';
import { IconoCerrar, IconoChevron, IconoBusqueda, IconoFiltroLimpiar } from '../utils/iconos';
import { normalizarTexto } from '../utils/validadores';

export default function PaginaCobroAportes() {
  const usuario = useAuthStore((s) => s.usuario);
  const [motivos, setMotivos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [motivoExpandido, setMotivoExpandido] = useState(null);
  const [modalPago, setModalPago] = useState(null);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [busquedaComunero, setBusquedaComunero] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('pendientes');
  const [filtroTipoAporte, setFiltroTipoAporte] = useState('');
  const [detalleExceptuar, setDetalleExceptuar] = useState('');
  const [tipoContribucion, setTipoContribucion] = useState('economico');
  const [detalleMaterial, setDetalleMaterial] = useState('');

  const idSector = usuario?.id_sector;
  const isOnline = useOfflineStore((s) => s.isOnline);
  const actualizarPendientes = useOfflineStore((s) => s.actualizarPendientes);
  const setDatosDesdeCache = useOfflineStore((s) => s.setDatosDesdeCache);
  const limpiarIndicadorCache = useOfflineStore((s) => s.limpiarIndicadorCache);

  const calcularMonto = (motivo, comunero) => {
    if (!motivo.monto_base) return null;
    const factor = motivo.aplica_por_medidor ? (comunero?.cantidad_medidores || 1) : 1;
    return Number(motivo.monto_base) * factor;
  };

  const cargarDatos = useCallback(async () => {
    if (!idSector) return;
    const cacheKey = `/aportes/pendientes?id_sector=${idSector}`;
    try {
      setLoading(true);
      setError('');
      const res = await listarPendientes(idSector);
      const datos = res.datos || [];
      setMotivos(datos);
      // Guardar en caché para uso offline
      await cacheService.guardarEnCache(cacheKey, datos);
      limpiarIndicadorCache();
    } catch (err) {
      // Si es error de red, intentar servir desde caché
      if (!navigator.onLine || err.code === 'ERR_NETWORK') {
        const cached = await cacheService.obtenerDeCache(cacheKey);
        if (cached) {
          setMotivos(cached.datos);
          setDatosDesdeCache(cached.timestamp);
        } else {
          setError('Sin conexión y sin datos en caché. Conectáte a internet para cargar los datos.');
        }
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar pendientes');
      }
    } finally {
      setLoading(false);
    }
  }, [idSector, limpiarIndicadorCache, setDatosDesdeCache]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const cerrarModal = () => {
    setModalPago(null);
    setMetodoPago('efectivo');
    setDetalleExceptuar('');
    setTipoContribucion('economico');
    setDetalleMaterial('');
  };

  const handlePagar = async () => {
    if (!modalPago) return;

    // Si es material, no se registra monto
    const esMaterial = modalPago.es_voluntario && tipoContribucion === 'material';

    const datos = {
      id_motivo_aporte: modalPago.id_motivo_aporte,
      id_comunero: modalPago.id_comunero,
      monto: esMaterial ? null : modalPago.monto_calculado,
      metodo_pago: esMaterial ? null : metodoPago,
      tipo_contribucion: esMaterial ? 'material' : 'dinero',
      detalle_material: esMaterial ? detalleMaterial : null,
    };

    // Modo offline: encolar para sincronización posterior
    if (!navigator.onLine) {
      try {
        await syncQueueService.encolar({
          accion: 'POST',
          modulo: 'aportes',
          url: '/aportes/pagar',
          datos,
        });
        // Actualización optimista del estado local
        setMotivos((prev) =>
          prev.map((m) => {
            if (m.id_motivo_aporte !== datos.id_motivo_aporte) return m;
            const comunero = m.pendientes?.find((p) => p.id_comunero === datos.id_comunero);
            return {
              ...m,
              pendientes: m.pendientes?.filter((p) => p.id_comunero !== datos.id_comunero) || [],
              registrados: [
                ...(m.registrados || []),
                { ...comunero, estado: 'pagado', origen: 'local' },
              ],
            };
          })
        );
        await actualizarPendientes();
        setSuccess('Cobro guardado localmente. Se sincronizará al recuperar conexión.');
        cerrarModal();
        setTipoContribucion('economico');
        setDetalleMaterial('');
        setTimeout(() => setSuccess(''), 4000);
      } catch (err) {
        setError('Error al guardar localmente: ' + err.message);
      }
      return;
    }

    try {
      setLoading(true);
      await registrarPagoAporte(datos);
      setSuccess(esMaterial ? 'Aporte no económico registrado' : 'Pago registrado exitosamente');
      cerrarModal();
      setTipoContribucion('economico');
      setDetalleMaterial('');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar pago');
    } finally {
      setLoading(false);
    }
  };

  const handleExceptuar = async () => {
    if (!modalPago) return;

    // Modo offline: encolar para sincronización posterior
    if (!navigator.onLine) {
      try {
        await syncQueueService.encolar({
          accion: 'POST',
          modulo: 'aportes',
          url: `/aportes/exceptuar/${modalPago.id_registro_aporte}`,
          datos: { detalle: detalleExceptuar || undefined },
        });
        // Actualización optimista del estado local
        setMotivos((prev) =>
          prev.map((m) => {
            if (m.id_motivo_aporte !== modalPago.id_motivo_aporte) return m;
            const comunero = m.pendientes?.find((p) => p.id_comunero === modalPago.id_comunero);
            return {
              ...m,
              pendientes: m.pendientes?.filter((p) => p.id_comunero !== modalPago.id_comunero) || [],
              registrados: [
                ...(m.registrados || []),
                { ...comunero, estado: 'exceptuado', origen: 'local' },
              ],
            };
          })
        );
        await actualizarPendientes();
        setSuccess('Excepción guardada localmente. Se sincronizará al recuperar conexión.');
        cerrarModal();
        setTimeout(() => setSuccess(''), 4000);
      } catch (err) {
        setError('Error al guardar localmente: ' + err.message);
      }
      return;
    }

    try {
      setLoading(true);
      await exceptuarRegistro(modalPago.id_registro_aporte, detalleExceptuar);
      setSuccess('Comunero exceptuado exitosamente');
      cerrarModal();
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al exceptuar');
    } finally {
      setLoading(false);
    }
  };

  const totalStats = {
    pendientes: motivos.reduce((s, m) => s + (m.pendientes?.length || 0), 0),
    registrados: motivos.reduce((s, m) => s + (m.registrados?.length || 0), 0),
  };

  if (!idSector) {
    return <div className="text-center py-12 text-gray-600">No tienes un sector asignado</div>;
  }

  return (
    <div className="container mx-auto px-3 py-4">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Cobro de Aportes</h1>
          <p className="text-gray-600">Registra los pagos de los comuneros de tu sector</p>
        </div>
        <button type="button" onClick={cargarDatos} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm">
          Actualizar lista
        </button>
      </div>

      

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-red-100 text-sm font-medium mb-1">Pendientes</p>
          <p className="text-2xl font-bold">{totalStats.pendientes}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-green-100 text-sm font-medium mb-1">Registrados</p>
          <p className="text-2xl font-bold">{totalStats.registrados}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros de Búsqueda</p>
          <button
            type="button"
            onClick={() => {
              setBusquedaComunero('');
              setFiltroEstado('pendientes');
              setFiltroTipoAporte('');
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
            <input type="text" placeholder="Buscar comunero..." value={busquedaComunero} onChange={(e) => setBusquedaComunero(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="todos">Todos los aportes</option>
              <option value="pendientes">Solo pendientes</option>
              <option value="completados">Completados</option>
            </select>
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroTipoAporte} onChange={(e) => setFiltroTipoAporte(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los tipos</option>
              {[...new Set(motivos.map((m) => m.tipo_aporte).filter(Boolean))].sort().map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && motivos.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : motivos.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No hay aportes pendientes para tu sector</p>
        </div>
      ) : (
        <div className="space-y-4">
          {motivos.map((motivo, idx) => {
            const pendientesFiltrados = (motivo.pendientes || []).filter((p) => {
              if (busquedaComunero) {
                const q = normalizarTexto(busquedaComunero);
                if (!normalizarTexto(`${p.nombres} ${p.apellidos} ${p.cedula}`).includes(q)) return false;
              }
              return true;
            });
            const registradosFiltrados = (motivo.registrados || []).filter((p) => {
              if (busquedaComunero) {
                const q = normalizarTexto(busquedaComunero);
                if (!normalizarTexto(`${p.nombres} ${p.apellidos} ${p.cedula}`).includes(q)) return false;
              }
              return true;
            });
            if (filtroTipoAporte && motivo.tipo_aporte !== filtroTipoAporte) return null;
            if (filtroEstado === 'pendientes' && pendientesFiltrados.length === 0) return null;
            if (filtroEstado === 'completados' && registradosFiltrados.length === 0) return null;

            return (
              <div key={idx} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <button type="button"
                  onClick={() => setMotivoExpandido(motivoExpandido === idx ? null : idx)}
                  className="w-full px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-gray-800 break-words">{motivo.descripcion}</h3>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap mt-1.5">
                      <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">{motivo.tipo_aporte}</span>
                      {motivo.es_voluntario && <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">Voluntario</span>}
                      {motivo.aplica_por_medidor && <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Por medidor</span>}
                      {motivo.monto_base && <span className="text-[10px] sm:text-xs text-gray-500 font-medium">${Number(motivo.monto_base).toFixed(2)}</span>}
                      {motivo.fecha_creacion && <span className="text-[10px] sm:text-xs text-gray-400">Creado: {new Date(motivo.fecha_creacion).toLocaleDateString('es-EC', { year: 'numeric', month: 'short', day: 'numeric' })}</span>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4 border-t pt-3 sm:border-t-0 sm:pt-0 border-gray-100 flex-shrink-0">
                    <div className="text-xs sm:text-sm font-medium text-gray-600">
                      <span className="text-red-600 font-semibold">{pendientesFiltrados.length} pendientes</span>
                      <span className="mx-1.5 text-gray-300">|</span>
                      <span className="text-green-600 font-semibold">{registradosFiltrados.length} pagados</span>
                    </div>
                    <IconoChevron className={`text-gray-400 transition-transform duration-200 ${motivoExpandido === idx ? 'rotate-180' : ''}`} size={20} />
                  </div>
                </button>

                {motivoExpandido === idx && (
                  <div className="border-t px-4 sm:px-3 py-2">
                    <div className="mb-4">
                      <label className="text-xs sm:text-sm font-bold text-gray-500 uppercase tracking-wider">Pendientes de cobro ({pendientesFiltrados.length})</label>
                      {pendientesFiltrados.length === 0 ? (
                        <p className="text-green-600 text-sm mt-1">No hay comuneros pendientes</p>
                      ) : (
                        <div className="space-y-3 mt-2">
                          {pendientesFiltrados.map((p) => {
                            const montoTotal = calcularMonto(motivo, p);
                            return (
                              <div key={p.id_comunero} className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-gray-50 rounded-lg p-3 gap-3">
                                <div className="flex-1">
                                  <p className="font-semibold text-gray-800 text-sm sm:text-base">{p.nombres} {p.apellidos}</p>
                                  <p className="text-xs text-gray-500 mt-0.5">{p.cedula} — {p.sector}{motivo.aplica_por_medidor ? ` (${p.cantidad_medidores} medidor${p.cantidad_medidores !== 1 ? 'es' : ''})` : ''}</p>
                                  {montoTotal !== null && <p className="text-xs text-blue-600 font-semibold mt-1">Monto a cobrar: ${montoTotal.toFixed(2)}</p>}
                                </div>
                                <div className="flex gap-2 w-full sm:w-auto flex-shrink-0">
                                  <button type="button"
                                    onClick={() => { setModalPago({ ...p, id_registro_aporte: p.id_registro_aporte, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, monto_calculado: montoTotal, aplica_por_medidor: motivo.aplica_por_medidor, es_voluntario: motivo.es_voluntario, accion: 'cobrar' }); setMetodoPago('efectivo'); }}
                                    className="flex-1 sm:flex-none justify-center text-center px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                                  >
                                    Cobrar
                                  </button>
                                  <button type="button"
                                    onClick={() => { setModalPago({ ...p, id_registro_aporte: p.id_registro_aporte, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, monto_calculado: montoTotal, aplica_por_medidor: motivo.aplica_por_medidor, es_voluntario: motivo.es_voluntario, accion: 'exceptuar' }); setDetalleExceptuar(''); }}
                                    className="flex-1 sm:flex-none justify-center text-center px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                                  >
                                    Exceptuar
                                  </button>
                                </div>
                              </div>
                            );
                      })}
                      </div>
                    )}
                    </div>

                    {registradosFiltrados.length > 0 && (
                      <div>
                        <label className="text-xs sm:text-sm font-bold text-gray-500 uppercase tracking-wider">Procesados ({registradosFiltrados.length})</label>
                        <div className="space-y-2 mt-2">
                          {registradosFiltrados.map((p) => (
                            <div key={p.id_comunero} className="flex flex-col sm:flex-row sm:justify-between sm:items-start md:items-center bg-green-50 rounded-lg p-3 gap-2">
                              <div>
                                <p className="font-semibold text-gray-800 text-sm">{p.nombres} {p.apellidos}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{p.cedula} — {p.sector}</p>
                              </div>
                              <span className={`w-fit text-center text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                                p.estado === 'pagado' ? 'bg-green-200 text-green-800' :
                                p.estado === 'exceptuado' ? 'bg-red-200 text-red-800' :
                                'bg-gray-200 text-gray-800'
                              }`}>
                                {p.estado === 'pagado' ? 'Pagado' :
                                 p.estado === 'exceptuado' ? 'Exceptuado' : 'Pendiente'}
                              </span>
                              {p.origen === 'local' && (
                                <span className="w-fit text-center text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-medium flex items-center gap-1">
                                  <svg className="size-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                                  Local
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalPago && modalPago.accion === 'cobrar' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Registrar Pago</h2>
              <button type="button" onClick={cerrarModal} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            {modalPago.monto_calculado !== null ? (
              <p className="text-lg font-bold text-blue-600 mb-4">
                Monto a cobrar: ${Number(modalPago.monto_calculado).toFixed(2)}
              </p>
            ) : null}

            {/* Para aportes voluntarios: elegir tipo de contribución */}
            {modalPago.es_voluntario && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de contribución</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTipoContribucion('economico')}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${tipoContribucion === 'economico' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
                    Económico
                  </button>
                  <button type="button" onClick={() => setTipoContribucion('material')}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${tipoContribucion === 'material' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
                    No económico
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {tipoContribucion === 'material' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Detalle del aporte *</label>
                  <textarea value={detalleMaterial} onChange={(e) => setDetalleMaterial(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={3}
                    placeholder="Ej: Entregó 5 bloques de cemento" required />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Método de Pago</label>
                  <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia</option>
                    <option value="deposito">Depósito</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button type="button" onClick={cerrarModal} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button type="button" onClick={handlePagar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Confirmar Cobro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalPago && modalPago.accion === 'exceptuar' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Exceptuar Comunero</h2>
              <button type="button" onClick={cerrarModal} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            <p className="text-sm text-orange-600 mb-4">Se marcará como exceptuado y no se le cobrará este aporte.</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Motivo de excepción (opcional)</label>
              <textarea value={detalleExceptuar} onChange={(e) => setDetalleExceptuar(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Tiene problemas económicos" />
            </div>
            <div className="flex gap-3 mt-6">
              <button type="button" onClick={cerrarModal} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button type="button" onClick={handleExceptuar} disabled={loading} className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Confirmar Excepción'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
