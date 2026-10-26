import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { useOutletContext } from 'react-router-dom';
import { obtenerDashboard, obtenerMovimientosRecientes, obtenerTendenciaMensual, obtenerDistribucionGastos, obtenerDistribucionIngresos } from '../services/servicioDashboard';
import useAuthStore from '../context/authStore';

const TendenciaChart = lazy(() => import('../components/TendenciaChart'));
const ComparacionChart = lazy(() => import('../components/ComparacionChart'));
const DistribucionChart = lazy(() => import('../components/DistribucionChart'));

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

const formatearMoneda = (valor) => '$' + Number(valor).toFixed(2);
const formatearFecha = (f) => new Date(f).toLocaleDateString();
const formatearMes = (mes) => {
  const [a, m] = mes.split('-');
  const nombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return nombres[parseInt(m) - 1] + ' ' + a;
};

export default function PaginaDashboard() {
  const usuario = useAuthStore((s) => s.usuario);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [tendencia, setTendencia] = useState([]);
  const [distGastos, setDistGastos] = useState([]);
  const [distIngresos, setDistIngresos] = useState([]);

  const { periodoSeleccionado } = useOutletContext() || {};
  const periodoAnio = periodoSeleccionado?.anio || new Date().getFullYear();

  const [periodoFiltro, setPeriodoFiltro] = useState('mes');
  const [pagina, setPagina] = useState(1);
  const PAGE_SIZE = 20;

  const [fechaInicio, setFechaInicio] = useState(() => {
    const hoy = new Date();
    const anio = periodoSeleccionado?.anio || hoy.getFullYear();
    if (anio === hoy.getFullYear()) {
      const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      return inicio.toISOString().split('T')[0];
    } else {
      return `${anio}-01-01`;
    }
  });

  const [fechaFin, setFechaFin] = useState(() => {
    const hoy = new Date();
    const anio = periodoSeleccionado?.anio || hoy.getFullYear();
    if (anio === hoy.getFullYear()) {
      return hoy.toISOString().split('T')[0];
    } else {
      return `${anio}-12-31`;
    }
  });

  const [naturaleza, setNaturaleza] = useState('todas');

  useEffect(() => {
    if (periodoAnio) {
      const hoy = new Date();
      if (periodoAnio === hoy.getFullYear()) {
        const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(hoy.toISOString().split('T')[0]);
        setPeriodoFiltro('mes');
      } else {
        setFechaInicio(`${periodoAnio}-01-01`);
        setFechaFin(`${periodoAnio}-12-31`);
        setPeriodoFiltro('anio');
      }
    }
  }, [periodoAnio]);

  const params = useMemo(() => {
    const p = {};
    if (periodoSeleccionado?.id_periodo_gestion) {
      p.id_periodo_gestion = periodoSeleccionado.id_periodo_gestion;
    }
    if (fechaInicio) p.fecha_inicio = fechaInicio;
    if (fechaFin) p.fecha_fin = fechaFin;
    if (naturaleza !== 'todas') p.naturaleza = naturaleza;
    return p;
  }, [fechaInicio, fechaFin, naturaleza, periodoSeleccionado]);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true); setError('');
      const [dashRes, movRes, tenRes, dgRes, diRes] = await Promise.all([
        obtenerDashboard(params),
        obtenerMovimientosRecientes(params),
        obtenerTendenciaMensual(params),
        obtenerDistribucionGastos(params),
        obtenerDistribucionIngresos(params),
      ]);
      setData(dashRes.datos);
      setMovimientos(movRes.datos || []);
      setTendencia(tenRes.datos || []);
      setDistGastos(dgRes.datos || []);
      setDistIngresos(diRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar dashboard');
    } finally {
      setLoading(false);
    }
  }, [params]);

  const resetPagina = useCallback(() => setPagina(1), []);

  useEffect(() => { resetPagina(); cargarDatos(); }, [cargarDatos, resetPagina]);

  const aplicarFiltro = (tipo) => {
    const calendarAnio = periodoAnio || new Date().getFullYear();
    const hoy = new Date();
    const esAnioActual = calendarAnio === hoy.getFullYear();

    const refHoy = esAnioActual ? hoy : new Date(calendarAnio, 11, 31);
    let inicio;

    switch (tipo) {
      case 'mes':
        inicio = esAnioActual
          ? new Date(refHoy.getFullYear(), refHoy.getMonth(), 1)
          : new Date(refHoy.getFullYear(), 0, 1);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(refHoy.toISOString().split('T')[0]);
        break;
      case 'trimestre':
        inicio = new Date(refHoy.getTime());
        inicio.setMonth(inicio.getMonth() - 3);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(refHoy.toISOString().split('T')[0]);
        break;
      case 'anio':
        inicio = new Date(refHoy.getFullYear(), 0, 1);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(refHoy.toISOString().split('T')[0]);
        break;
      case 'todo':
        setFechaInicio('');
        setFechaFin('');
        break;
    }
    setPeriodoFiltro(tipo);
  };

  const resumen = data?.resumen;

  if (loading && !data) {
    return <div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div className="container mx-auto px-3 py-4 space-y-4">
      <div className="mb-2">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-sm text-gray-600">Resumen económico de la comunidad — Bienvenido, {usuario?.comunero ? `${usuario.comunero.nombres} ${usuario.comunero.apellidos}` : usuario?.nombre_usuario}</p>
      </div>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}

      {resumen && (
        <>
          <div className="flex overflow-x-auto gap-2 pb-2 sm:grid sm:grid-cols-3 sm:gap-3 mb-4 scrollbar-thin">
            {/* Saldo Actual */}
            {(() => {
              const esSaldoPositivo = resumen.saldo >= 0;
              const saldoBg = esSaldoPositivo ? 'bg-blue-100 border border-blue-200 text-blue-900' : 'bg-orange-100 border border-orange-200 text-orange-900';
              const saldoLabelColor = esSaldoPositivo ? 'text-blue-700' : 'text-orange-700';
              return (
                <div className={`rounded-lg shadow-sm p-2.5 sm:p-4 border ${saldoBg} flex-shrink-0 w-32 xs:w-36 sm:w-auto`}>
                  <p className={`text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate ${saldoLabelColor}`}>Saldo Actual</p>
                  <p className="text-base sm:text-lg md:text-xl font-bold truncate">{formatearMoneda(resumen.saldo)}</p>
                </div>
              );
            })()}
            <div className="bg-green-100 border border-green-200 rounded-lg shadow-sm p-2.5 sm:p-4 text-green-900 flex-shrink-0 w-32 xs:w-36 sm:w-auto">
              <p className="text-green-700 text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate">Total Ingresos</p>
              <p className="text-base sm:text-lg md:text-xl font-bold truncate">{formatearMoneda(resumen.total_ingresos)}</p>
            </div>
            <div className="bg-red-100 border border-red-200 rounded-lg shadow-sm p-2.5 sm:p-4 text-red-900 flex-shrink-0 w-32 xs:w-36 sm:w-auto">
              <p className="text-red-700 text-xs sm:text-sm font-medium mb-0.5 sm:mb-1 truncate">Total Gastos</p>
              <p className="text-base sm:text-lg md:text-xl font-bold truncate">{formatearMoneda(resumen.total_gastos)}</p>
            </div>
          </div>

          {data?.comunero && (
            <div className="bg-white border border-gray-150 rounded-lg shadow-sm p-3">
              <h3 className="font-semibold text-gray-800 text-sm mb-3">Mis Contribuciones</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50/50 p-2.5 rounded-lg border border-green-100/50">
                  <p className="text-xs text-green-600 font-medium mb-1">Aportes Pagados</p>
                  <p className="text-lg font-bold text-green-800">{data.comunero.aportes_pagados}</p>
                </div>
                <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100/50">
                  <p className="text-xs text-blue-600 font-medium mb-1">Multas Pagadas</p>
                  <p className="text-lg font-bold text-blue-800">{data.comunero.multas_pagadas}</p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex gap-2">
                {['mes', 'trimestre', 'anio', 'todo'].map((t) => (
                  <button type="button" key={t} onClick={() => aplicarFiltro(t)} className={`px-3 py-1.5 rounded text-sm font-medium ${periodoFiltro === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {t === 'mes' ? 'Este Mes' : t === 'trimestre' ? 'Trimestre' : t === 'anio' ? 'Este Año' : 'Todo'}
                  </button>
                ))}
              </div>
              <input type="date" value={fechaInicio} onChange={(e) => { setFechaInicio(e.target.value); setPeriodoFiltro('personalizado'); }} className="border rounded px-2 py-1.5 text-sm" />
              <input type="date" value={fechaFin} onChange={(e) => { setFechaFin(e.target.value); setPeriodoFiltro('personalizado'); }} className="border rounded px-2 py-1.5 text-sm" />
              <div className="w-px h-6 bg-gray-300 mx-1" />
              <div className="flex gap-2">
                {[
                  { key: 'todas', label: 'Todo' },
                  { key: 'ingreso', label: 'Solo Ingresos' },
                  { key: 'egreso', label: 'Solo Egresos' },
                ].map((n) => (
                  <button type="button" key={n.key} onClick={() => setNaturaleza(n.key)} className={`px-3 py-1.5 rounded text-sm font-medium ${naturaleza === n.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {n.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {tendencia.length > 0 && (
            <>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Tendencia Mensual</h2>
                <Suspense fallback={<div className="h-[300px] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}>
                  <TendenciaChart tendencia={tendencia} formatearMes={formatearMes} formatearMoneda={formatearMoneda} />
                </Suspense>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Comparación Mensual</h2>
                <Suspense fallback={<div className="h-[300px] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}>
                  <ComparacionChart tendencia={tendencia} formatearMes={formatearMes} formatearMoneda={formatearMoneda} />
                </Suspense>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {distIngresos.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Ingresos por Categoría</h2>
                <Suspense fallback={<div className="h-[260px] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}>
                  <DistribucionChart distData={distIngresos} colors={COLORS} formatearMoneda={formatearMoneda} />
                </Suspense>
              </div>
            )}
            {distGastos.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Gastos por Categoría</h2>
                <Suspense fallback={<div className="h-[260px] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}>
                  <DistribucionChart distData={distGastos} colors={COLORS} formatearMoneda={formatearMoneda} />
                </Suspense>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-md">
            <div className="px-3 py-2 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800">Listado del Balance</h3>
              <div className="flex gap-2">
                {['todas', 'ingreso', 'egreso'].map((n) => (
                  <button type="button" key={n} onClick={() => setNaturaleza(n)} className={`px-2 py-1 text-xs rounded ${naturaleza === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    {n === 'todas' ? 'Todo' : n === 'ingreso' ? 'Ingresos' : 'Egresos'}
                  </button>
                ))}
              </div>
            </div>
            {movimientos.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No hay movimientos en el periodo seleccionado</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Detalle</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {movimientos.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE).map((m) => {
                        const nat = m.tipo_movimiento?.naturaleza?.trim()?.toLowerCase();
                        const esIngreso = nat === 'ingreso';
                        return (
                          <tr key={m.id_movimiento} className="hover:bg-gray-50">
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900">{formatearFecha(m.fecha_movimiento)}</td>
                            <td className="px-3 py-2 text-sm text-gray-600">{m.detalle || '-'}</td>
                            <td className={`px-3 py-2 whitespace-nowrap text-sm font-semibold text-right ${esIngreso ? 'text-green-600' : 'text-red-600'}`}>
                              {esIngreso ? '+' : '-'}{formatearMoneda(m.monto)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {movimientos.length > PAGE_SIZE && (
                  <div className="px-3 py-3 border-t border-gray-200 flex justify-between items-center">
                    <p className="text-sm text-gray-500">
                      Página {pagina} de {Math.ceil(movimientos.length / PAGE_SIZE)} ({movimientos.length} registros)
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPagina((p) => Math.max(1, p - 1))}
                        disabled={pagina === 1}
                        className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-40 hover:bg-gray-50"
                      >
                        Anterior
                      </button>
                      <button
                        type="button"
                        onClick={() => setPagina((p) => p + 1)}
                        disabled={pagina >= Math.ceil(movimientos.length / PAGE_SIZE)}
                        className="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-40 hover:bg-gray-50"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
