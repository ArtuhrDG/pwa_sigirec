import { useState, useEffect, useCallback } from 'react';
import { listarMultas, listarTiposMulta, crearMulta, crearMultaMasiva, actualizarMulta, eliminarMulta, pagarMulta, pagarMultasMasivo } from '../services/servicioMultas';
import { listarComuneros } from '../services/servicioComuneros';
import SelectorPeriodo from '../components/SelectorPeriodo';
import useAuthStore from '../context/authStore';
import syncQueueService from '../services/syncQueueService';
import useOfflineStore from '../context/offlineStore';
import cacheService from '../services/cacheService';
import { IconoAgregar, IconoBusqueda, IconoCheck, IconoEditar, IconoEliminar, IconoCerrar, IconoChevronDown, IconoChevronUp, IconoFiltroLimpiar } from '../utils/iconos';

function ConfirmarPagoModal({ multa, idsMultas, comunero, total, metodo_pago, onMetodoPagoChange, onConfirm, onCancel, loading }) {
  const esIndividual = !!multa;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Confirmar Pago</h2>
          <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
        </div>
        {esIndividual ? (
          <div className="space-y-2">
            <p className="text-gray-600">
              Vas a registar el pago de la multa de <span className="font-semibold text-gray-800">${Number(multa.monto).toFixed(2)}</span>
            </p>
            <p className="text-sm text-gray-500">
              {multa.t_tipos_multa?.nombre_tipo_multa} &mdash; {multa.t_comuneros?.nombres} {multa.t_comuneros?.apellidos}
            </p>
            {multa.motivo && <p className="text-sm text-gray-500">Motivo: {multa.motivo}</p>}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-gray-600">
              Vas a registar el pago de <span className="font-semibold">{idsMultas?.length || 0} multas</span> de{' '}
              <span className="font-semibold text-gray-800">{comunero?.nombres} {comunero?.apellidos}</span>
            </p>
            <p className="text-lg font-bold text-gray-800">Total: ${(total || 0).toFixed(2)}</p>
          </div>
        )}

        {/* Selector de método de pago */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Método de pago</label>
          <div className="grid grid-cols-3 gap-2">
            {['efectivo', 'transferencia', 'deposito'].map((metodo) => (
              <button
                key={metodo}
                type="button"
                onClick={() => onMetodoPagoChange(metodo)}
                className={`py-2 px-3 rounded-lg text-sm font-medium border-2 transition-all capitalize ${
                  metodo_pago === metodo
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {metodo === 'efectivo' ? '💵' : metodo === 'transferencia' ? '📱' : '🏦'} {metodo}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
          <button type="button" onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
            {loading ? 'Pagando...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmarEliminarModal({ multa, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Eliminar Multa</h2>
          <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
        </div>
        <p className="text-gray-600">
          ¿Est&aacute; seguro de eliminar esta multa pendiente de{' '}
          <span className="font-semibold">${Number(multa.monto).toFixed(2)}</span>?
        </p>
        <p className="text-sm text-gray-500 mt-1">
          {multa.t_tipos_multa?.nombre_tipo_multa} &mdash; {multa.t_comuneros?.nombres} {multa.t_comuneros?.apellidos}
        </p>
        <div className="flex gap-3 mt-6">
          <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
          <button type="button" onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:bg-gray-400">
            {loading ? 'Eliminando...' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PaginaMultas() {
  const usuario = useAuthStore((s) => s.usuario);
  const tieneCargo = useAuthStore((s) => s.tieneCargo);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const pendientes = useOfflineStore((s) => s.pendientes);
  const sincronizar = useOfflineStore((s) => s.sincronizar);
  const actualizarPendientes = useOfflineStore((s) => s.actualizarPendientes);
  const setDatosDesdeCache = useOfflineStore((s) => s.setDatosDesdeCache);
  const limpiarIndicadorCache = useOfflineStore((s) => s.limpiarIndicadorCache);
  const esSecretario = tieneCargo('secretario');
  const esVocal = tieneCargo('vocal');
  const [multas, setMultas] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modoOffline, setModoOffline] = useState(false);

  const [filtroEstado, setFiltroEstado] = useState('pendiente');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(null);
  const [modalPago, setModalPago] = useState(null);
  const [modalEliminar, setModalEliminar] = useState(null);
  const [form, setForm] = useState({ id_tipo_multa: '', ids_comuneros: [], monto: '', motivo: '', fecha_multa: new Date().toISOString().split('T')[0] });
  const [metodoPagoMulta, setMetodoPagoMulta] = useState('efectivo'); // para el modal de pago de multas
  const [comuneros, setComuneros] = useState([]);
  const [busquedaComuneros, setBusquedaComuneros] = useState('');
  const [expandidos, setExpandidos] = useState(new Set());
  const [periodoAnio, setPeriodoAnio] = useState(null);

  const toggleExpandido = (idComunero) => {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(idComunero)) next.delete(idComunero);
      else next.add(idComunero);
      return next;
    });
  };

  const cacheKey = `multas_${filtroEstado}_${filtroTipo}_${busqueda}`;

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setModoOffline(false);
      const params = {};
      if (filtroEstado) params.estado = filtroEstado;
      if (filtroTipo) params.id_tipo_multa = filtroTipo;
      if (busqueda) params.busqueda = busqueda;
      const [multasRes, tiposRes] = await Promise.all([listarMultas(params), listarTiposMulta()]);
      setMultas(multasRes.datos || []);
      setTipos(tiposRes.datos || []);
      await cacheService.guardarEnCache(cacheKey, { multas: multasRes.datos || [], tipos: tiposRes.datos || [] });
      limpiarIndicadorCache();
    } catch (err) {
      if (!navigator.onLine) {
        setModoOffline(true);
        try {
          const cached = await cacheService.obtenerDeCache(cacheKey);
          if (cached) {
            setMultas(cached.datos.multas || []);
            setTipos(cached.datos.tipos || []);
            setDatosDesdeCache(cached.timestamp);
          }
        } catch (_cacheErr) { /* silent */ }
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar multas');
      }
    } finally {
      setLoading(false);
    }
  }, [filtroEstado, filtroTipo, busqueda, cacheKey, limpiarIndicadorCache, setDatosDesdeCache]);

  useEffect(() => {
    const timeout = setTimeout(() => cargarDatos(), 500);
    return () => clearTimeout(timeout);
  }, [busqueda]);

  useEffect(() => { cargarDatos(); }, [filtroEstado, filtroTipo, cargarDatos]);

  const handlePeriodoChange = (periodo) => {
    setPeriodoAnio(periodo?.anio || null);
  };

  const fechaMinPeriodo = periodoAnio ? `${periodoAnio}-01-01` : undefined;
  const fechaMaxPeriodo = periodoAnio ? `${periodoAnio}-12-31` : undefined;

  useEffect(() => {
    const intervalo = setInterval(() => cargarDatos(), 30000);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  const abrirModalCrear = async () => {
    setForm({ id_tipo_multa: '', ids_comuneros: [], monto: '', motivo: '', fecha_multa: new Date().toISOString().split('T')[0] });
    setError('');
    setBusquedaComuneros('');
    setModalCrear(true);
    try {
      const filtroComuneros = { estado: 'activo' };
      if (esVocal && usuario?.id_sector) {
        filtroComuneros.id_sector = usuario.id_sector;
      }
      const res = await listarComuneros(filtroComuneros);
      setComuneros(res.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar comuneros');
    }
    const resTipos = await listarTiposMulta();
    setTipos(resTipos.datos || []);
    if (resTipos.datos?.length === 1) {
      setForm((prev) => ({ ...prev, id_tipo_multa: String(resTipos.datos[0].id_tipo_multa) }));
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
    if (!form.id_tipo_multa || !form.ids_comuneros.length || !form.monto) {
      setError('Tipo de multa, comunero(s) y monto son obligatorios');
      return;
    }

    const payload = { ...form, ids_comuneros: form.ids_comuneros };

    if (!navigator.onLine) {
      await syncQueueService.encolar({ accion: 'POST', modulo: 'multas', url: '/multas/masivo', datos: payload });
      await actualizarPendientes();
      setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
      setModalCrear(false);
      setTimeout(() => setSuccess(''), 4000);
      return;
    }
    try {
      setLoading(true);
      if (form.ids_comuneros.length === 1) {
        await crearMulta({ ...form, id_comunero: form.ids_comuneros[0] });
      } else {
        await crearMultaMasiva(payload);
      }
      setSuccess('Multa(s) registrada(s) exitosamente');
      setModalCrear(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al crear multa');
    } finally {
      setLoading(false);
    }
  };

  const abrirModalEditar = (multa) => {
    setModalEditar(multa);
    setForm({ id_tipo_multa: String(multa.id_tipo_multa || ''), ids_comuneros: [String(multa.id_comunero)], monto: String(multa.monto), motivo: multa.motivo || '', fecha_multa: multa.fecha_multa ? multa.fecha_multa.split('T')[0] : new Date().toISOString().split('T')[0] });
    setError('');
  };

  const handleActualizar = async (e) => {
    e.preventDefault();
    if (!form.id_tipo_multa || !form.monto) { setError('Tipo de multa y monto son obligatorios'); return; }
    try {
      setLoading(true); setError('');
      await actualizarMulta(modalEditar.id_multa, { id_tipo_multa: form.id_tipo_multa, monto: form.monto, motivo: form.motivo, fecha_multa: form.fecha_multa });
      setSuccess('Multa actualizada exitosamente');
      setModalEditar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar');
    } finally { setLoading(false); }
  };

  const handleEliminarMulta = async () => {
    if (!modalEliminar) return;
    try {
      setLoading(true);
      await eliminarMulta(modalEliminar.id_multa);
      setSuccess('Multa eliminada exitosamente');
      setModalEliminar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar');
    } finally { setLoading(false); }
  };

  const handlePagar = async () => {
    if (!modalPago) return;
    try {
      setLoading(true);
      if (modalPago.multa) {
        if (!navigator.onLine) {
          await syncQueueService.encolar({ accion: 'PATCH', modulo: 'multas', url: `/multas/${modalPago.multa.id_multa}/pagar`, datos: { metodo_pago: metodoPagoMulta } });
          await actualizarPendientes();
          setMultas((prev) => prev.map((d) => d.id_multa === modalPago.multa.id_multa ? { ...d, estado: 'pagado' } : d));
        } else {
          await pagarMulta(modalPago.multa.id_multa, metodoPagoMulta);
        }
      } else if (modalPago.idsMultas?.length) {
        if (!navigator.onLine) {
          for (const id of modalPago.idsMultas) {
            await syncQueueService.encolar({ accion: 'PATCH', modulo: 'multas', url: `/multas/${id}/pagar`, datos: { metodo_pago: metodoPagoMulta } });
          }
          await actualizarPendientes();
          setMultas((prev) => prev.map((d) => modalPago.idsMultas.includes(d.id_multa) ? { ...d, estado: 'pagado' } : d));
        } else {
          await pagarMultasMasivo(modalPago.idsMultas);
        }
      }
      setSuccess(modalPago.multa ? 'Multa pagada exitosamente' : 'Multas pagadas exitosamente');
      setModalPago(null);
      setMetodoPagoMulta('efectivo'); // reset
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al pagar');
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    pendientes: multas.filter((d) => d.estado === 'pendiente').reduce((s, d) => s + Number(d.monto), 0),
    pagadas: multas.filter((d) => d.estado === 'pagado').reduce((s, d) => s + Number(d.monto), 0),
    cantidadPendientes: multas.filter((d) => d.estado === 'pendiente').length,
    cantidadPagadas: multas.filter((d) => d.estado === 'pagado').length,
  };

  const gruposComuneros = multas.reduce((map, m) => {
    const idc = m.id_comunero;
    if (!map.has(idc)) {
      map.set(idc, {
        id_comunero: idc,
        comunero: m.t_comuneros,
        multas: [],
        totalPendiente: 0,
      });
    }
    const grupo = map.get(idc);
    grupo.multas.push(m);
    if (m.estado === 'pendiente') {
      grupo.totalPendiente += Number(m.monto);
    }
    return map;
  }, new Map());

  const comunerosFiltrados = comuneros.filter((c) => {
    if (!busquedaComuneros) return true;
    const q = busquedaComuneros.toLowerCase();
    return c.nombres?.toLowerCase().includes(q) || c.apellidos?.toLowerCase().includes(q) || c.cedula?.includes(q);
  });

  return (
    <div className="container mx-auto px-3 py-4">
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Gesti&oacute;n de Multas</h1>
          <p className="text-gray-600">Registra y administra las multas de los comuneros</p>
          <div className="mt-2">
            <SelectorPeriodo onChange={handlePeriodoChange} />
          </div>
        </div>
        <button type="button" onClick={abrirModalCrear} className="w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg flex items-center gap-2 transition-colors text-sm sm:text-base">
          <IconoAgregar size={20} /> Nueva Multa
        </button>
      </div>



      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3 mb-4">
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg shadow-md p-3 sm:p-4 text-white">
          <p className="text-amber-100 text-xs sm:text-sm font-medium mb-1 truncate">Pendiente</p>
          <p className="text-lg sm:text-2xl font-bold">${stats.pendientes.toFixed(2)}</p>
          <p className="text-red-100 text-[10px] sm:text-xs truncate">{stats.cantidadPendientes} multas</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-3 sm:p-4 text-white">
          <p className="text-green-100 text-xs sm:text-sm font-medium mb-1 truncate">Pagado</p>
          <p className="text-lg sm:text-2xl font-bold">${stats.pagadas.toFixed(2)}</p>
          <p className="text-green-100 text-[10px] sm:text-xs truncate">{stats.cantidadPagadas} multas</p>
        </div>
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-3 sm:p-4 text-white">
          <p className="text-blue-100 text-xs sm:text-sm font-medium mb-1 truncate">Total Multas</p>
          <p className="text-lg sm:text-2xl font-bold">{multas.length}</p>
          <p className="text-blue-100 text-[10px] sm:text-xs invisible sm:block">-</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-3 sm:p-4 text-white">
          <p className="text-purple-100 text-xs sm:text-sm font-medium mb-1 truncate">Cant. Pendiente</p>
          <p className="text-lg sm:text-2xl font-bold">{stats.cantidadPendientes}</p>
          <p className="text-purple-100 text-[10px] sm:text-xs invisible sm:block">-</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros de Búsqueda</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setFiltroEstado('');
              setFiltroTipo('');
            }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Limpiar filtros"
          >
            <IconoFiltroLimpiar size={18} />
            <span>Limpiar</span>
          </button>
        </div>
        <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-thin scroll-smooth items-center snap-x md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
          <div className="min-w-[200px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <input type="text" placeholder="Buscar por nombre o cédula..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendientes</option>
              <option value="pagado">Pagadas</option>
            </select>
          </div>
          {!esSecretario ? (
            <div className="min-w-[180px] md:min-w-0 flex-shrink-0 snap-start w-full">
              <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                <option value="">Todos los tipos</option>
                {tipos.map((t) => <option key={t.id_tipo_multa} value={t.id_tipo_multa}>{t.nombre_tipo_multa}</option>)}
              </select>
            </div>
          ) : (
            <div className="hidden md:block w-full" />
          )}
        </div>
      </div>

      {loading && multas.length === 0 ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : multas.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay multas registradas</p></div>
      ) : (
        <div className="grid gap-4">
          {[...gruposComuneros.values()].map((grupo) => {
            const expandido = expandidos.has(grupo.id_comunero);
            return (
              <div key={grupo.id_comunero} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <button type="button" onClick={() => toggleExpandido(grupo.id_comunero)} className="w-full text-left">
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-b px-3 py-2 hover:bg-gray-200 transition-colors">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <span className="text-gray-400">{expandido ? <IconoChevronUp size={20} /> : <IconoChevronDown size={20} />}</span>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">
                            {grupo.comunero?.nombres} {grupo.comunero?.apellidos}
                          </h3>
                          <div className="flex gap-4 mt-0.5 text-sm text-gray-600">
                            <span>C&eacute;dula: {grupo.comunero?.cedula}</span>
                            <span>Sector: {grupo.comunero?.sector?.nombre_sector}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {grupo.totalPendiente > 0 && (
                          <>
                            <p className="text-2xl font-bold text-amber-600">${grupo.totalPendiente.toFixed(2)}</p>
                            <p className="text-xs text-gray-500">pendiente</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
                {expandido && (
                  <>
                    <div className="bg-gray-50 p-4 space-y-3">
                      {grupo.multas.map((m) => (
                        <div
                          key={m.id_multa}
                          className={`bg-white rounded-xl shadow-sm p-3 border-l-4 flex flex-col gap-2 transition-shadow ${
                            m.estado === 'pendiente' ? 'border-amber-500' : 'border-green-500'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                  m.estado === 'pendiente' ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'
                                }`}>
                                  {m.estado}
                                </span>
                                {m.t_tipos_multa && (
                                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                                    {m.t_tipos_multa.nombre_tipo_multa}
                                  </span>
                                )}
                              </div>
                              {m.motivo && (
                                <p className="text-sm font-semibold text-gray-800 break-words leading-snug">
                                  {m.motivo}
                                </p>
                              )}
                            </div>

                            <div className="text-right shrink-0">
                              <p className={`text-lg font-bold ${m.estado === 'pendiente' ? 'text-amber-600' : 'text-green-600'}`}>
                                ${Number(m.monto).toFixed(2)}
                              </p>
                              {m.fecha_multa && (
                                <p className="text-[10px] text-gray-400 mt-0.5">
                                  {new Date(m.fecha_multa).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>

                          {m.estado === 'pendiente' && (
                            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); abrirModalEditar(m); }}
                                className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1.5 bg-blue-50 rounded-lg transition-colors"
                              >
                                <IconoEditar size={14} />
                                <span>Editar</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setModalEliminar(m); }}
                                className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 px-3 py-1.5 bg-red-50 rounded-lg transition-colors"
                              >
                                <IconoEliminar size={14} />
                                <span>Eliminar</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setModalPago({ multa: m }); }}
                                className="flex items-center gap-1 text-xs font-semibold text-white px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                              >
                                <IconoCheck size={14} />
                                <span>Pagar</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    {grupo.multas.some((m) => m.estado === 'pendiente') && (
                      <div className="bg-gray-100 px-6 py-3 border-t flex justify-end">
                        <button type="button" onClick={(e) => { e.stopPropagation(); setModalPago({ idsMultas: grupo.multas.filter((m) => m.estado === 'pendiente').map((m) => m.id_multa), comunero: grupo.comunero, total: grupo.totalPendiente }); }} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2">
                          <IconoCheck size={16} /> Cobrar todo ({grupo.multas.filter((m) => m.estado === 'pendiente').length})
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalPago && (
        <ConfirmarPagoModal
          multa={modalPago.multa || null}
          idsMultas={modalPago.idsMultas || null}
          comunero={modalPago.comunero || null}
          total={modalPago.total || null}
          metodo_pago={metodoPagoMulta}
          onMetodoPagoChange={setMetodoPagoMulta}
          onConfirm={handlePagar}
          onCancel={() => { setModalPago(null); setMetodoPagoMulta('efectivo'); }}
          loading={loading}
        />
      )}

      {modalEliminar && (
        <ConfirmarEliminarModal
          multa={modalEliminar}
          onConfirm={handleEliminarMulta}
          onCancel={() => setModalEliminar(null)}
          loading={loading}
        />
      )}

      {modalCrear && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Nueva Multa</h2>
              <button type="button" onClick={() => setModalCrear(false)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleCrear} className="p-6">
              {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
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
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Multa *</label>
                  {esSecretario && tipos.length === 1 ? (
                    <input type="text" value={tipos[0]?.nombre_tipo_multa || 'Inasistencia a reuniones'} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                  ) : (
                    <select required value={form.id_tipo_multa} onChange={(e) => setForm({ ...form, id_tipo_multa: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un tipo</option>
                      {tipos.map((t) => <option key={t.id_tipo_multa} value={t.id_tipo_multa}>{t.nombre_tipo_multa}</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha de la multa
                    {periodoAnio && <span className="text-xs text-gray-400 ml-1">(Periodo {periodoAnio})</span>}
                  </label>
                  <input
                    type="date"
                    value={form.fecha_multa}
                    onChange={(e) => setForm({ ...form, fecha_multa: e.target.value })}
                    min={fechaMinPeriodo}
                    max={fechaMaxPeriodo}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  {periodoAnio && <p className="text-xs text-amber-600 mt-1">Solo se permiten fechas del año {periodoAnio}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Motivo</label>
                  <textarea value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Motivo de la multa" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModalCrear(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Creando...' : form.ids_comuneros.length > 1 ? 'Crear Multas' : 'Crear Multa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalEditar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Editar Multa</h2>
              <button type="button" onClick={() => setModalEditar(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleActualizar} className="p-6">
              {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Comunero</label>
                  <input type="text" value={`${modalEditar.t_comuneros?.nombres || ''} ${modalEditar.t_comuneros?.apellidos || ''}`} disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Multa *</label>
                  <select required value={form.id_tipo_multa} onChange={(e) => setForm({ ...form, id_tipo_multa: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un tipo</option>
                    {tipos.map((t) => <option key={t.id_tipo_multa} value={t.id_tipo_multa}>{t.nombre_tipo_multa}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fecha
                    {periodoAnio && <span className="text-xs text-gray-400 ml-1">(Periodo {periodoAnio})</span>}
                  </label>
                  <input
                    type="date"
                    value={form.fecha_multa}
                    onChange={(e) => setForm({ ...form, fecha_multa: e.target.value })}
                    min={fechaMinPeriodo}
                    max={fechaMaxPeriodo}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  {periodoAnio && <p className="text-xs text-amber-600 mt-1">Solo se permiten fechas del año {periodoAnio}</p>}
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