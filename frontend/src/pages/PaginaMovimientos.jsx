import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { listarMovimientos, listarTiposMovimiento, obtenerResumen, crearMovimiento, actualizarMovimiento, eliminarMovimiento } from '../services/servicioMovimientos';
import SelectorPeriodo from '../components/SelectorPeriodo';
import { obtenerDatosReporteEconomico } from '../services/servicioReporteEconomico';
import generarReporteEconomicoPDF from '../utils/generarReporteEconomicoPDF';
import syncQueueService from '../services/syncQueueService';
import useOfflineStore from '../context/offlineStore';
import cacheService from '../services/cacheService';
import useAuthStore from '../context/authStore';
import { IconoAgregar, IconoEditar, IconoEliminar, IconoCerrar, IconoPDF, IconoFiltroLimpiar } from '../utils/iconos';

function ConfirmarEliminarModal({ movimiento, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Anular Movimiento</h2>
          <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
        </div>
        <p className="text-gray-600">
          &iquest;Est&aacute; seguro de anular este movimiento de{' '}
          <span className="font-semibold">${Number(movimiento.monto).toFixed(2)}</span>?
        </p>
        <p className="text-sm text-gray-500 mt-1">
          {movimiento.tipo_movimiento?.nombre_tipo_movimiento} &mdash; {movimiento.detalle || 'Sin detalle'}
        </p>
        <div className="flex gap-3 mt-6">
          <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
          <button type="button" onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:bg-gray-400">
            {loading ? 'Anulando...' : 'Anular'}
          </button>
        </div>
      </div>
    </div>
  );
}

const formVacio = {
  id_tipo_movimiento: '',
  monto: '',
  detalle: '',
  fecha_movimiento: new Date().toISOString().split('T')[0],
};

export default function PaginaMovimientos() {
  const isOnline = useOfflineStore((s) => s.isOnline);
  const pendientes = useOfflineStore((s) => s.pendientes);
  const sincronizar = useOfflineStore((s) => s.sincronizar);
  const actualizarPendientes = useOfflineStore((s) => s.actualizarPendientes);
  const setDatosDesdeCache = useOfflineStore((s) => s.setDatosDesdeCache);
  const limpiarIndicadorCache = useOfflineStore((s) => s.limpiarIndicadorCache);
  const usuario = useAuthStore((s) => s.usuario);
  const [movimientos, setMovimientos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modoOffline, setModoOffline] = useState(false);
  const [generandoReporte, setGenerandoReporte] = useState(false);
  const [tipoReporte, setTipoReporte] = useState('anual');
  const [reporteFechaInicio, setReporteFechaInicio] = useState('');
  const [reporteFechaFin, setReporteFechaFin] = useState('');

  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroIdTipo, setFiltroIdTipo] = useState('');
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('');
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaDebounced, setBusquedaDebounced] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setBusquedaDebounced(busqueda), 500);
    return () => clearTimeout(timer);
  }, [busqueda]);

  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });
  const [naturalezaMov, setNaturalezaMov] = useState('ingreso');
  const [eliminarTarget, setEliminarTarget] = useState(null);
  const { periodoSeleccionado } = useOutletContext() || {};
  const periodoAnio = periodoSeleccionado?.anio || null;

  const esEgresoExcedido = useMemo(() => {
    if (naturalezaMov !== 'egreso') return false;
    const montoIngresado = parseFloat(form.monto) || 0;
    const saldoDisp = resumen?.saldo_disponible || 0;

    if (editando) {
      const montoAnterior = Number(editando.monto) || 0;
      return montoIngresado > (saldoDisp + montoAnterior);
    } else {
      return montoIngresado > saldoDisp;
    }
  }, [naturalezaMov, form.monto, resumen, editando]);

  const paramsFiltro = useMemo(() => {
    const p = {};
    if (periodoSeleccionado?.id_periodo_gestion) {
      p.id_periodo_gestion = periodoSeleccionado.id_periodo_gestion;
    }
    if (filtroTipo) p.tipo = filtroTipo;
    if (filtroIdTipo) p.id_tipo_movimiento = filtroIdTipo;
    if (filtroFechaDesde) p.fecha_desde = filtroFechaDesde;
    if (filtroFechaHasta) p.fecha_hasta = filtroFechaHasta;
    if (busquedaDebounced) p.busqueda = busquedaDebounced;
    return p;
  }, [periodoSeleccionado, filtroTipo, filtroIdTipo, filtroFechaDesde, filtroFechaHasta, busquedaDebounced]);

  const cacheKey = useMemo(() => {
    return `movimientos_${periodoSeleccionado?.id_periodo_gestion || 'active'}_${filtroTipo}_${filtroIdTipo}_${filtroFechaDesde}_${filtroFechaHasta}_${busquedaDebounced}`;
  }, [periodoSeleccionado, filtroTipo, filtroIdTipo, filtroFechaDesde, filtroFechaHasta, busquedaDebounced]);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setModoOffline(false);
      const [movRes, resumenRes, tiposRes] = await Promise.allSettled([
        listarMovimientos(paramsFiltro),
        obtenerResumen(paramsFiltro),
        listarTiposMovimiento(),
      ]);
      if (movRes.status === 'fulfilled') setMovimientos(movRes.value.datos || []);
      if (resumenRes.status === 'fulfilled') setResumen(resumenRes.value.datos);
      if (tiposRes.status === 'fulfilled') setTipos(tiposRes.value.datos || []);
      const fallos = [movRes, resumenRes, tiposRes].filter(r => r.status === 'rejected');
      if (fallos.length > 0) {
        const err = fallos[0].reason;
        if (!navigator.onLine) {
          setModoOffline(true);
          try {
            const cached = await cacheService.obtenerDeCache(cacheKey);
            if (cached) {
              setMovimientos(cached.datos.movimientos || []);
              setResumen(cached.datos.resumen || null);
              setTipos(cached.datos.tipos || []);
              setDatosDesdeCache(cached.timestamp);
            }
          } catch (_cacheErr) { /* silent */ }
        } else {
          setError(err.response?.data?.mensaje || 'Error al cargar datos');
        }
      } else {
        await cacheService.guardarEnCache(cacheKey, {
          movimientos: movRes.status === 'fulfilled' ? movRes.value.datos || [] : [],
          resumen: resumenRes.status === 'fulfilled' ? resumenRes.value.datos : null,
          tipos: tiposRes.status === 'fulfilled' ? tiposRes.value.datos || [] : [],
        });
        limpiarIndicadorCache();
      }
    } finally {
      setLoading(false);
    }
  }, [paramsFiltro, cacheKey, limpiarIndicadorCache, setDatosDesdeCache]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);



  const fechaMinPeriodo = periodoAnio ? `${periodoAnio}-01-01` : undefined;
  const fechaMaxPeriodo = periodoAnio ? `${periodoAnio}-12-31` : undefined;

  useEffect(() => {
    const intervalo = setInterval(() => cargarDatos(), 30000);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  const abrirModalCrear = async (naturaleza) => {
    setNaturalezaMov(naturaleza);
    setEditando(null);
    setForm({ ...formVacio });
    setError('');
    setModal('crear');
    if (tipos.length === 0) {
      try {
        const res = await listarTiposMovimiento();
        if (res?.datos) setTipos(res.datos);
      } catch (e) { /* silent */ }
    }
  };

  const nat = (v) => v?.trim().toLowerCase();
  const esIngreso = (m) => nat(m.tipo_movimiento?.naturaleza) === 'ingreso';
  const tiposFiltrados = tipos.filter((t) => nat(t.naturaleza) === naturalezaMov);
  const tiposParaFiltro = !filtroTipo
    ? tipos
    : tipos.filter((t) => nat(t.naturaleza) === (filtroTipo === 'ingreso' ? 'ingreso' : 'egreso'));

  const abrirModalEditar = (mov) => {
    setNaturalezaMov(nat(mov.tipo_movimiento?.naturaleza) === 'ingreso' ? 'ingreso' : 'egreso');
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
      await actualizarPendientes();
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

  const handleEliminar = async () => {
    if (!eliminarTarget) return;
    if (!navigator.onLine) {
      await syncQueueService.encolar({ accion: 'DELETE', modulo: 'movimientos', url: `/movimientos/${eliminarTarget.id_movimiento}`, datos: {} });
      await actualizarPendientes();
      setMovimientos((prev) => prev.filter((m) => m.id_movimiento !== eliminarTarget.id_movimiento));
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setEliminarTarget(null);
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      await eliminarMovimiento(eliminarTarget.id_movimiento);
      setSuccess('Movimiento anulado exitosamente');
      setEliminarTarget(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al anular');
    }
  };

  const handleDescargarReporte = async () => {
    try {
      setGenerandoReporte(true);
      setError('');
      const params = { anio: periodoAnio || new Date().getFullYear(), tipo: tipoReporte };
      if (tipoReporte === 'personalizado') {
        params.fecha_inicio = reporteFechaInicio;
        params.fecha_fin = reporteFechaFin;
      }
      const res = await obtenerDatosReporteEconomico(params);
      if (res.ok && res.datos) {
        const nombreCompleto = usuario?.comunero?.nombres && usuario?.comunero?.apellidos
          ? `${usuario.comunero.nombres} ${usuario.comunero.apellidos}`
          : usuario?.nombre_usuario || 'Sistema';
        await generarReporteEconomicoPDF(res.datos, nombreCompleto);
      } else {
        setError(res.mensaje || 'Error al obtener datos del reporte');
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al generar reporte económico');
    } finally {
      setGenerandoReporte(false);
    }
  };

  return (
      <div className="container mx-auto px-3 py-4">
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Ingresos y Egresos</h1>
          <p className="text-gray-600">Registra y administra los movimientos económicos de la comunidad</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button type="button" onClick={() => abrirModalCrear('ingreso')} className="flex-1 sm:flex-none justify-center bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 px-4 rounded-lg flex items-center gap-2 transition-colors text-sm sm:text-base">
            <IconoAgregar size={20} /> Nuevo Ingreso
          </button>
          <button type="button" onClick={() => abrirModalCrear('egreso')} className="flex-1 sm:flex-none justify-center bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 px-4 rounded-lg flex items-center gap-2 transition-colors text-sm sm:text-base">
            <IconoAgregar size={20} /> Nuevo Egreso
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-3 mb-4 flex flex-wrap items-center gap-2">
        <label className="text-sm font-medium text-gray-700">Informe:</label>
        <select value={tipoReporte} onChange={(e) => setTipoReporte(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
          <option value="anual">Anual</option>
          <option value="trimestre">Trimestral</option>
          <option value="mensual">Mensual</option>
          <option value="personalizado">Personalizado</option>
        </select>
        {tipoReporte === 'personalizado' && (
          <>
            <input type="date" value={reporteFechaInicio} onChange={(e) => setReporteFechaInicio(e.target.value)} className="border rounded px-2 py-1.5 text-sm" />
            <span className="text-gray-400">a</span>
            <input type="date" value={reporteFechaFin} onChange={(e) => setReporteFechaFin(e.target.value)} className="border rounded px-2 py-1.5 text-sm" />
          </>
        )}
        <button type="button" onClick={handleDescargarReporte} disabled={generandoReporte || (tipoReporte === 'personalizado' && (!reporteFechaInicio || !reporteFechaFin))} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-1.5 px-2.5 rounded-lg flex items-center gap-1.5 transition-colors disabled:bg-gray-400 text-sm">
          {generandoReporte ? (
            <span className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
          ) : (
            <IconoPDF size={18} />
          )}
          {generandoReporte ? 'Generando...' : 'Descargar PDF'}
        </button>
      </div>



      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      {resumen && (
        <div className="flex overflow-x-auto gap-2 pb-2 sm:grid sm:grid-cols-3 sm:gap-3 mb-4 scrollbar-thin">
          <div className="bg-green-100 border border-green-200 rounded-lg shadow-sm p-2.5 sm:p-4 text-green-900 flex-shrink-0 w-32 xs:w-36 sm:w-auto">
            <p className="text-green-700 text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate">
              <span className="hidden xs:inline">Total </span>Ingresos
            </p>
            <p className="text-base sm:text-lg md:text-xl font-bold truncate">${resumen.total_ingresos.toFixed(2)}</p>
          </div>
          <div className="bg-red-100 border border-red-200 rounded-lg shadow-sm p-2.5 sm:p-4 text-red-900 flex-shrink-0 w-32 xs:w-36 sm:w-auto">
            <p className="text-red-700 text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate">
              <span className="hidden xs:inline">Total </span>Egresos
            </p>
            <p className="text-base sm:text-lg md:text-xl font-bold truncate">${resumen.total_egresos.toFixed(2)}</p>
          </div>
          {(() => {
            const esSaldoPositivo = resumen.saldo >= 0;
            const saldoBg = esSaldoPositivo ? 'bg-blue-100 border border-blue-200 text-blue-900' : 'bg-orange-100 border border-orange-200 text-orange-900';
            const saldoLabelColor = esSaldoPositivo ? 'text-blue-700' : 'text-orange-700';
            return (
              <div className={`rounded-lg shadow-sm p-2.5 sm:p-4 border ${saldoBg} flex-shrink-0 w-32 xs:w-36 sm:w-auto`}>
                <p className={`text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate ${saldoLabelColor}`}>Saldo</p>
                <p className="text-base sm:text-lg md:text-xl font-bold truncate">${resumen.saldo.toFixed(2)}</p>
              </div>
            );
          })()}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros de Búsqueda</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setFiltroTipo('');
              setFiltroIdTipo('');
              setFiltroFechaDesde('');
              setFiltroFechaHasta('');
            }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Limpiar filtros"
          >
            <IconoFiltroLimpiar size={18} />
            <span>Limpiar</span>
          </button>
        </div>
        <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-thin scroll-smooth items-center snap-x md:grid md:grid-cols-5 md:overflow-visible md:pb-0">
          <div className="min-w-[180px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <input type="text" placeholder="Buscar por detalle..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroTipo} onChange={(e) => { setFiltroTipo(e.target.value); setFiltroIdTipo(''); }} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los tipos</option>
              <option value="ingreso">Ingresos</option>
              <option value="egreso">Egresos</option>
            </select>
          </div>
          <div className="min-w-[180px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroIdTipo} onChange={(e) => setFiltroIdTipo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los motivos</option>
              {tiposParaFiltro.map((t) => <option key={t.id_tipo_movimiento} value={t.id_tipo_movimiento}>{t.nombre_tipo_movimiento}</option>)}
            </select>
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full flex items-center gap-1.5">
            <span className="text-xs text-gray-500 flex-shrink-0 md:hidden">Desde:</span>
            <input type="date" value={filtroFechaDesde} onChange={(e) => setFiltroFechaDesde(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full flex items-center gap-1.5">
            <span className="text-xs text-gray-500 flex-shrink-0 md:hidden">Hasta:</span>
            <input type="date" value={filtroFechaHasta} onChange={(e) => setFiltroFechaHasta(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
        </div>
      </div>

      {loading && movimientos.length === 0 ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : movimientos.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay movimientos registrados</p></div>
      ) : (
        <>
          {/* Vista de Tabla para Pantallas Medianas/Grandes */}
          <div className="hidden sm:block bg-white rounded-lg shadow-sm overflow-hidden overflow-x-auto">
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
                {movimientos.map((m) => {
                  const esConsolidado = m.consolidado;
                  const esSaldoInicial = m.detalle && m.detalle.includes('Saldo inicial');
                  return (
                    <tr key={m.id_movimiento} className={`hover:bg-gray-50 ${m.estado !== 'activo' ? 'opacity-50' : ''}`}>
                      <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900">{new Date(m.fecha_movimiento).toLocaleDateString()}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${esIngreso(m) ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            {m.tipo_movimiento?.nombre_tipo_movimiento}
                          </span>
                          {esConsolidado && <span className="px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700">consolidado</span>}
                          {m.estado === 'anulado' && <span className="px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-600">anulado</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-600">{m.detalle || '-'}</td>
                      <td className={`px-3 py-2 whitespace-nowrap text-sm font-semibold text-right ${esIngreso(m) ? 'text-green-600' : 'text-red-600'}`}>
                        {m.estado === 'anulado' ? <span className="line-through">${Number(m.monto).toFixed(2)}</span> : `${esIngreso(m) ? '+' : '-'}$${Number(m.monto).toFixed(2)}`}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-center space-x-1">
                        {m.estado === 'activo' && !esSaldoInicial && (
                          <>
                            <button type="button" onClick={() => abrirModalEditar(m)} disabled={esConsolidado} className={`p-1 rounded transition-colors ${esConsolidado ? 'text-gray-300 cursor-not-allowed' : 'text-blue-600 hover:bg-blue-50'}`} title={esConsolidado ? 'Movimiento consolidado - no editable' : 'Editar'}>
                              <IconoEditar size={18} />
                            </button>
                            <button type="button" onClick={() => setEliminarTarget(m)} disabled={esConsolidado} className={`p-1 rounded transition-colors ${esConsolidado ? 'text-gray-300 cursor-not-allowed' : 'text-red-600 hover:bg-red-50'}`} title={esConsolidado ? 'Movimiento consolidado - no editable' : 'Anular'}>
                              <IconoEliminar size={18} />
                            </button>
                          </>
                        )}
                        {m.estado === 'activo' && esSaldoInicial && (
                          <span className="text-xs text-gray-400 italic font-medium px-2 py-1 bg-gray-100 rounded">Saldo inicial</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista de Tarjetas para Dispositivos Móviles */}
          <div className="sm:hidden space-y-4">
            {movimientos.map((m) => {
              const esConsolidado = m.consolidado;
              const esSaldoInicial = m.detalle && m.detalle.includes('Saldo inicial');
              const esIngresoMov = esIngreso(m);
              return (
                <div key={m.id_movimiento} className={`bg-white p-4 rounded-lg shadow-sm border-l-4 flex flex-col gap-3 transition-shadow ${
                    esIngresoMov ? 'border-green-500' : 'border-red-500'
                  } ${m.estado !== 'activo' ? 'opacity-60' : ''}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                          esIngresoMov ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {m.tipo_movimiento?.nombre_tipo_movimiento || (esIngresoMov ? 'Ingreso' : 'Egreso')}
                        </span>
                        {esConsolidado && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 uppercase">
                            consolidado
                          </span>
                        )}
                        {m.estado === 'anulado' && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-600 uppercase">
                            anulado
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-gray-800 break-words leading-snug">
                        {m.detalle || <span className="text-gray-400 italic">Sin detalle</span>}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`text-lg font-bold ${esIngresoMov ? 'text-green-600' : 'text-red-600'}`}>
                        {m.estado === 'anulado' ? (
                          <span className="line-through">${Number(m.monto).toFixed(2)}</span>
                        ) : (
                          `${esIngresoMov ? '+' : '-'}$${Number(m.monto).toFixed(2)}`
                        )}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(m.fecha_movimiento).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {m.estado === 'activo' && !esConsolidado && !esSaldoInicial && (
                    <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => abrirModalEditar(m)}
                        className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1.5 bg-blue-50 rounded-lg transition-colors"
                      >
                        <IconoEditar size={14} />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEliminarTarget(m)}
                        className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 px-3 py-1.5 bg-red-50 rounded-lg transition-colors"
                      >
                        <IconoEliminar size={14} />
                        <span>Anular</span>
                      </button>
                    </div>
                  )}
                  {m.estado === 'activo' && esSaldoInicial && (
                    <div className="flex justify-end pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-400 italic font-medium px-2 py-0.5 bg-gray-100 rounded">Saldo inicial del periodo</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {eliminarTarget && (
        <ConfirmarEliminarModal
          movimiento={eliminarTarget}
          onConfirm={handleEliminar}
          onCancel={() => setEliminarTarget(null)}
          loading={loading}
        />
      )}

      {modal === 'crear' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">{editando ? 'Editar' : 'Nuevo'} {naturalezaMov === 'ingreso' ? 'ingreso' : 'egreso'}</h2>
              <button type="button" onClick={() => { setModal(null); setEditando(null); }} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de {naturalezaMov === 'ingreso' ? 'Ingreso' : 'Egreso'} *</label>
                  <select required value={form.id_tipo_movimiento} onChange={(e) => setForm({ ...form, id_tipo_movimiento: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un tipo</option>
                    {tiposFiltrados.map((t) => <option key={t.id_tipo_movimiento} value={t.id_tipo_movimiento}>{t.nombre_tipo_movimiento}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                  {esEgresoExcedido && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium flex items-center gap-1">
                      <span>⚠️ Advertencia: Saldo insuficiente. El saldo disponible máximo es de ${(resumen?.saldo_disponible + (editando ? Number(editando.monto) : 0)).toFixed(2)}.</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Detalle</label>
                  <textarea value={form.detalle} onChange={(e) => setForm({ ...form, detalle: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Detalle del movimiento" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha
                    {periodoAnio && <span className="text-xs text-gray-400 ml-1">(Periodo {periodoAnio})</span>}
                  </label>
                  <input
                    type="date"
                    value={form.fecha_movimiento}
                    onChange={(e) => setForm({ ...form, fecha_movimiento: e.target.value })}
                    min={fechaMinPeriodo}
                    max={fechaMaxPeriodo}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  {periodoAnio && (
                    <p className="text-xs text-amber-600 mt-1">Solo se permiten fechas del año {periodoAnio}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => { setModal(null); setEditando(null); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading || esEgresoExcedido} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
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