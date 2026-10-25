import { useState, useEffect, useCallback, useMemo } from 'react';
import useAuthStore from '../context/authStore';
import useOfflineStore from '../context/offlineStore';
import { listarPorComunero, registrarPagoAporte, exceptuarRegistro } from '../services/servicioAportes';
import syncQueueService from '../services/syncQueueService';
import cacheService from '../services/cacheService';
import { IconoCerrar, IconoChevron, IconoBusqueda, IconoFiltroLimpiar } from '../utils/iconos';
import { normalizarTexto } from '../utils/validadores';

export default function PaginaCobroAportesPorComunero() {
  const usuario = useAuthStore((s) => s.usuario);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const actualizarPendientes = useOfflineStore((s) => s.actualizarPendientes);
  const setDatosDesdeCache = useOfflineStore((s) => s.setDatosDesdeCache);
  const limpiarIndicadorCache = useOfflineStore((s) => s.limpiarIndicadorCache);
  const [comuneros, setComuneros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [expandido, setExpandido] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroTipoAporte, setFiltroTipoAporte] = useState('');
  const [modalPago, setModalPago] = useState(null);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [detalleExceptuar, setDetalleExceptuar] = useState('');
  const [tipoContribucion, setTipoContribucion] = useState('economico');
  const [detalleMaterial, setDetalleMaterial] = useState('');

  const idSector = usuario?.id_sector;

  const cargarDatos = useCallback(async () => {
    if (!idSector) return;
    const cacheKey = `/aportes/por-comunero?id_sector=${idSector}`;
    try {
      setLoading(true);
      setError('');
      const res = await listarPorComunero(idSector);
      setComuneros(res.datos || []);
      // Guardar en caché al obtener datos frescos
      await cacheService.guardarEnCache(cacheKey, res.datos || []);
      limpiarIndicadorCache();
    } catch (err) {
      // Fallback offline: intentar cargar desde caché
      if (!navigator.onLine) {
        const cached = await cacheService.obtenerDeCache(cacheKey);
        if (cached) {
          setComuneros(cached.datos);
          setDatosDesdeCache(cached.timestamp);
        } else {
          setError('Sin conexión y no hay datos en caché');
        }
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar datos');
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
    const esMaterial = modalPago.es_voluntario && tipoContribucion === 'material';
    const datos = {
      id_motivo_aporte: modalPago.id_motivo_aporte,
      id_comunero: modalPago.id_comunero,
      monto: esMaterial ? null : modalPago.monto_calculado,
      metodo_pago: esMaterial ? null : metodoPago,
      tipo_contribucion: esMaterial ? 'material' : 'dinero',
      detalle_material: esMaterial ? detalleMaterial : null,
    };
    // Offline: encolar operación y actualizar estado local optimistamente
    if (!navigator.onLine) {
      await syncQueueService.encolar({
        accion: 'POST',
        modulo: 'aportes',
        url: '/aportes/pagar',
        datos,
      });
      setComuneros(prev => prev.map(c => {
        if (c.comunero.id_comunero !== datos.id_comunero) return c;
        return {
          ...c,
          registros: c.registros.map(r =>
            r.id_motivo_aporte === datos.id_motivo_aporte && r.estado === 'pendiente'
              ? { ...r, estado: 'pagado', monto: datos.monto, metodo_pago: datos.metodo_pago, tipo_contribucion: datos.tipo_contribucion, detalle: datos.detalle_material, origen: 'local' }
              : r
          ),
          resumen: {
            ...c.resumen,
            pendientes: Math.max(0, c.resumen.pendientes - 1),
            pagados: c.resumen.pagados + 1,
            total_pagado: c.resumen.total_pagado + Number(datos.monto || 0),
          },
        };
      }));
      await actualizarPendientes();
      setSuccess('Cobro guardado localmente. Se sincronizará al recuperar conexión.');
      cerrarModal();
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      setLoading(true);
      await registrarPagoAporte(datos);
      setSuccess(esMaterial ? 'Aporte no económico registrado' : 'Pago registrado exitosamente');
      cerrarModal();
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
    // Offline: encolar operación y actualizar estado local optimistamente
    if (!navigator.onLine) {
      await syncQueueService.encolar({
        accion: 'POST',
        modulo: 'aportes',
        url: `/aportes/exceptuar/${modalPago.id_registro_aporte}`,
        datos: { detalle: detalleExceptuar },
      });
      setComuneros(prev => prev.map(c => {
        if (c.comunero.id_comunero !== modalPago.id_comunero) return c;
        return {
          ...c,
          registros: c.registros.map(r =>
            r.id_registro_aporte === modalPago.id_registro_aporte && r.estado === 'pendiente'
              ? { ...r, estado: 'exceptuado', detalle: detalleExceptuar, origen: 'local' }
              : r
          ),
          resumen: {
            ...c.resumen,
            pendientes: Math.max(0, c.resumen.pendientes - 1),
            exceptuados: c.resumen.exceptuados + 1,
          },
        };
      }));
      await actualizarPendientes();
      setSuccess('Excepción guardada localmente. Se sincronizará al recuperar conexión.');
      cerrarModal();
      setTimeout(() => setSuccess(''), 4000);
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

  const filtrados = useMemo(() => {
    return comuneros.map((item) => {
      const registrosFiltrados = filtroTipoAporte
        ? item.registros.filter((r) => r.tipo_aporte === filtroTipoAporte)
        : item.registros;
      return {
        ...item,
        registros: registrosFiltrados,
      };
    }).filter((item) => {
      if (filtroTipoAporte && item.registros.length === 0) return false;
      if (busqueda) {
        const q = normalizarTexto(busqueda);
        if (!normalizarTexto(`${item.comunero.nombres} ${item.comunero.apellidos} ${item.comunero.cedula}`).includes(q)) return false;
      }
      
      const pendientes = item.registros.filter((r) => r.estado === 'pendiente').length;
      const pagados = item.registros.filter((r) => r.estado === 'pagado').length;
      const exceptuados = item.registros.filter((r) => r.estado === 'exceptuado').length;
      
      if (filtroEstado === 'pendientes' && pendientes === 0) return false;
      if (filtroEstado === 'completados' && pagados === 0 && exceptuados === 0) return false;
      return true;
    });
  }, [comuneros, busqueda, filtroEstado, filtroTipoAporte]);

  const totalStats = useMemo(() => ({
    comuneros: comuneros.length,
    pendientes: comuneros.reduce((s, c) => s + c.resumen.pendientes, 0),
    pagados: comuneros.reduce((s, c) => s + c.resumen.pagados, 0),
    exceptuados: comuneros.reduce((s, c) => s + c.resumen.exceptuados, 0),
    total_recaudado: comuneros.reduce((s, c) => s + c.resumen.total_pagado, 0),
  }), [comuneros]);

  const tiposAporte = useMemo(() => {
    const todosTipos = [];
    comuneros.forEach((item) => {
      item.registros.forEach((r) => {
        if (r.tipo_aporte) todosTipos.push(r.tipo_aporte);
      });
    });
    return [...new Set(todosTipos)].sort();
  }, [comuneros]);

  if (!idSector) {
    return <div className="text-center py-12 text-gray-600">No tienes un sector asignado</div>;
  }

  return (
    <div className="container mx-auto px-3 py-4">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Cobro de Aportes por Comunero</h1>
          <p className="text-gray-600">Vista general de aportes agrupados por comunero</p>
        </div>
        <button type="button" onClick={cargarDatos} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm">
          Actualizar
        </button>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-3 text-white">
          <p className="text-blue-100 text-xs font-medium mb-1">Comuneros</p>
          <p className="text-xl font-bold">{totalStats.comuneros}</p>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-md p-3 text-white">
          <p className="text-red-100 text-xs font-medium mb-1">Pendientes</p>
          <p className="text-xl font-bold">{totalStats.pendientes}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-3 text-white">
          <p className="text-green-100 text-xs font-medium mb-1">Pagados</p>
          <p className="text-xl font-bold">{totalStats.pagados}</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-md p-3 text-white">
          <p className="text-orange-100 text-xs font-medium mb-1">Exceptuados</p>
          <p className="text-xl font-bold">{totalStats.exceptuados}</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg shadow-md p-3 text-white">
          <p className="text-emerald-100 text-xs font-medium mb-1">Recaudado</p>
          <p className="text-xl font-bold">${totalStats.total_recaudado.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros de Búsqueda</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setFiltroEstado('todos');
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
            <input type="text" placeholder="Buscar comunero..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="todos">Todos los estados</option>
              <option value="pendientes">Con pendientes</option>
              <option value="completados">Completados</option>
            </select>
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroTipoAporte} onChange={(e) => setFiltroTipoAporte(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los tipos</option>
              {tiposAporte.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && filtrados.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No se encontraron comuneros</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((item, idx) => (
            <div key={item.comunero.id_comunero} className="bg-white rounded-lg shadow-sm overflow-hidden">
              <button type="button"
                onClick={() => setExpandido(expandido === idx ? null : idx)}
                className="w-full px-4 sm:px-5 py-3.5 sm:py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800 text-sm sm:text-base break-words">{item.comunero.nombres} {item.comunero.apellidos}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{item.comunero.cedula} — {item.comunero.sector}</p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 border-t pt-3 sm:border-t-0 sm:pt-0 border-gray-100 flex-shrink-0">
                  <div className="text-xs font-semibold text-gray-600">
                    {item.resumen.pendientes > 0 && <span className="text-red-600 mr-2">{item.resumen.pendientes} pend.</span>}
                    {item.resumen.pagados > 0 && <span className="text-green-600 mr-2">{item.resumen.pagados} pag.</span>}
                    {item.resumen.exceptuados > 0 && <span className="text-orange-600 mr-2">{item.resumen.exceptuados} exc.</span>}
                    {item.resumen.total_pagado > 0 && <span className="text-gray-900 block sm:inline sm:ml-2">Total: ${item.resumen.total_pagado.toFixed(2)}</span>}
                  </div>
                  <IconoChevron className={`text-gray-400 transition-transform duration-200 ${expandido === idx ? 'rotate-180' : ''}`} size={20} />
                </div>
              </button>

              {expandido === idx && (
                <div className="border-t px-4 sm:px-5 py-3">
                  {item.registros.length === 0 ? (
                    <p className="text-gray-500 text-sm">Sin registros</p>
                  ) : (
                    <div className="space-y-3">
                      {item.registros.map((r) => {
                        const montoTotal = r.monto_base ? (r.aplica_por_medidor ? Number(r.monto_base) * (item.comunero.cantidad_medidores || 1) : Number(r.monto_base)) : null;
                        return (
                          <div key={`${r.id_motivo_aporte}-${item.comunero.id_comunero}`} className={`flex flex-col sm:flex-row sm:justify-between sm:items-center rounded-lg p-3 gap-3 ${r.estado === 'pendiente' ? 'bg-gray-50' : r.estado === 'pagado' ? 'bg-green-50' : 'bg-red-50'}`}>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-gray-800 text-sm break-words">{r.motivo_descripcion}</p>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-indigo-100 text-indigo-700">{r.tipo_aporte}</span>
                                {r.es_voluntario && <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-purple-100 text-purple-700">Voluntario</span>}
                                {r.aplica_por_medidor && <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-amber-100 text-amber-700">x{item.comunero.cantidad_medidores} med.</span>}
                              </div>
                              {r.estado === 'pagado' && (
                                <p className="text-xs text-gray-500 mt-1.5">
                                  Recaudado: <span className="font-semibold text-gray-700">${Number(r.monto || 0).toFixed(2)}</span> — {r.tipo_contribucion === 'dinero' ? `Dinero (${r.metodo_pago})` : `Materiales (${r.detalle})`}
                                </p>
                              )}
                              {r.estado === 'exceptuado' && r.detalle && (
                                <p className="text-xs text-gray-500 mt-1.5">Motivo: <span className="font-medium text-gray-700">{r.detalle}</span></p>
                              )}
                              {r.estado === 'pendiente' && montoTotal !== null && (
                                <p className="text-xs text-blue-600 font-semibold mt-1">Monto a cobrar: ${montoTotal.toFixed(2)}</p>
                              )}
                            </div>
                            <div className="flex gap-2 w-full sm:w-auto sm:ml-3 flex-shrink-0">
                              {r.estado === 'pendiente' && (
                                <>
                                  <button type="button"
                                    onClick={(e) => { e.stopPropagation(); setModalPago({ id_comunero: item.comunero.id_comunero, id_registro_aporte: r.id_registro_aporte, id_motivo_aporte: r.id_motivo_aporte, monto_base: r.monto_base, monto_calculado: montoTotal, aplica_por_medidor: r.aplica_por_medidor, es_voluntario: r.es_voluntario, accion: 'cobrar' }); setMetodoPago('efectivo'); }}
                                    className="flex-1 sm:flex-none justify-center text-center px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-colors"
                                  >
                                    Cobrar
                                  </button>
                                  <button type="button"
                                    onClick={(e) => { e.stopPropagation(); setModalPago({ id_comunero: item.comunero.id_comunero, id_registro_aporte: r.id_registro_aporte, id_motivo_aporte: r.id_motivo_aporte, monto_base: r.monto_base, monto_calculado: montoTotal, aplica_por_medidor: r.aplica_por_medidor, es_voluntario: r.es_voluntario, accion: 'exceptuar' }); setDetalleExceptuar(''); }}
                                    className="flex-1 sm:flex-none justify-center text-center px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg transition-colors"
                                  >
                                    Exceptuar
                                  </button>
                                </>
                              )}
                              {r.estado === 'pagado' && (
                                <span className="w-full sm:w-auto text-center text-xs px-2.5 py-1 rounded-full font-semibold bg-green-200 text-green-800">
                                  {r.tipo_contribucion === 'dinero' ? 'Pagado' : 'Aporte Material'}
                                </span>
                              )}
                              {r.estado === 'exceptuado' && (
                                <span className="w-full sm:w-auto text-center text-xs px-2.5 py-1 rounded-full font-semibold bg-red-200 text-red-800">Exceptuado</span>
                              )}
                              {r.origen === 'local' && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700 inline-flex items-center gap-1">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" /></svg>
                                  Local
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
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
              Motivo: <span className="font-semibold">{comuneros.find(c => c.comunero.id_comunero === modalPago.id_comunero)?.registros.find(r => r.id_motivo_aporte === modalPago.id_motivo_aporte)?.motivo_descripcion || ''}</span>
            </p>
            {modalPago.monto_calculado !== null ? (
              <p className="text-lg font-bold text-blue-600 mb-4">
                Monto a cobrar: ${Number(modalPago.monto_calculado).toFixed(2)}
              </p>
            ) : null}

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
              Motivo: <span className="font-semibold">{comuneros.find(c => c.comunero.id_comunero === modalPago.id_comunero)?.registros.find(r => r.id_motivo_aporte === modalPago.id_motivo_aporte)?.motivo_descripcion || ''}</span>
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
