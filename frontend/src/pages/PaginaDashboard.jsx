import { useState, useEffect, useCallback, useMemo } from 'react';
import { obtenerDashboard, obtenerMovimientosRecientes, obtenerTendenciaMensual, obtenerDistribucionGastos, obtenerDistribucionIngresos } from '../services/servicioDashboard';
import useAuthStore from '../context/authStore';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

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

  const [periodoFiltro, setPeriodoFiltro] = useState('mes');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [naturaleza, setNaturaleza] = useState('todas');

  const params = useMemo(() => {
    const p = {};
    if (fechaInicio) p.fecha_inicio = fechaInicio;
    if (fechaFin) p.fecha_fin = fechaFin;
    if (naturaleza !== 'todas') p.naturaleza = naturaleza;
    return p;
  }, [fechaInicio, fechaFin, naturaleza]);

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

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const aplicarFiltro = (tipo) => {
    const hoy = new Date();
    let inicio;
    switch (tipo) {
      case 'mes':
        inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(hoy.toISOString().split('T')[0]);
        break;
      case 'trimestre':
        inicio = new Date();
        inicio.setMonth(inicio.getMonth() - 3);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(hoy.toISOString().split('T')[0]);
        break;
      case 'anio':
        inicio = new Date(hoy.getFullYear(), 0, 1);
        setFechaInicio(inicio.toISOString().split('T')[0]);
        setFechaFin(hoy.toISOString().split('T')[0]);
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
    <div className="container mx-auto px-4 py-6 space-y-6">
      <div className="mb-2">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600">Resumen económico de la comunidad — Bienvenido, {usuario?.nombre_usuario}</p>
      </div>
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}

      {resumen && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`rounded-lg shadow-md p-5 border-t-4 col-span-2 ${resumen.saldo >= 0 ? 'bg-gradient-to-br from-green-50 to-green-100 border-green-500' : 'bg-gradient-to-br from-red-50 to-red-100 border-red-500'}`}>
              <p className={`text-sm font-medium ${resumen.saldo >= 0 ? 'text-green-700' : 'text-red-700'}`}>Saldo Actual</p>
              <p className={`text-3xl font-bold mt-1 ${resumen.saldo >= 0 ? 'text-green-900' : 'text-red-900'}`}>{formatearMoneda(resumen.saldo)}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow-md p-5 border-t-4 border-blue-500">
              <p className="text-sm font-medium text-blue-700">Total Ingresos</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">{formatearMoneda(resumen.total_ingresos)}</p>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg shadow-md p-5 border-t-4 border-red-500">
              <p className="text-sm font-medium text-red-700">Total Gastos</p>
              <p className="text-3xl font-bold text-red-900 mt-1">{formatearMoneda(resumen.total_gastos)}</p>
            </div>
          </div>

          {data?.comunero && (
            <div className="bg-white rounded-lg shadow-md p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Mis Contribuciones</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-gray-500">Aportes Pagados</p><p className="text-2xl font-bold text-green-600">{data.comunero.aportes_pagados}</p></div>
                <div><p className="text-sm text-gray-500">Multas Pagadas</p><p className="text-2xl font-bold text-green-600">{data.comunero.multas_pagadas}</p></div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex gap-2">
                {['mes', 'trimestre', 'anio', 'todo'].map((t) => (
                  <button key={t} onClick={() => aplicarFiltro(t)} className={`px-3 py-1.5 rounded text-sm font-medium ${periodoFiltro === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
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
                  <button key={n.key} onClick={() => setNaturaleza(n.key)} className={`px-3 py-1.5 rounded text-sm font-medium ${naturaleza === n.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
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
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={tendencia.map(t => ({ ...t, mes: formatearMes(t.mes) }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatearMoneda(v)} />
                    <Legend />
                    <Line type="monotone" dataKey="ingresos" stroke="#3B82F6" strokeWidth={2} name="Ingresos" />
                    <Line type="monotone" dataKey="gastos" stroke="#EF4444" strokeWidth={2} name="Gastos" />
                    <Line type="monotone" dataKey="saldo" stroke="#10B981" strokeWidth={2} name="Saldo" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Comparación Mensual</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={tendencia.map(t => ({ ...t, mes: formatearMes(t.mes) }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatearMoneda(v)} />
                    <Legend />
                    <Bar dataKey="ingresos" fill="#3B82F6" name="Ingresos" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="gastos" fill="#EF4444" name="Gastos" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {distIngresos.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Ingresos por Categoría</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={distIngresos} dataKey="total" nameKey="nombre" cx="50%" cy="50%" outerRadius={80} label={({ nombre, percent }) => `${nombre} ${(percent * 100).toFixed(0)}%`}>
                      {distIngresos.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatearMoneda(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {distGastos.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Gastos por Categoría</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={distGastos} dataKey="total" nameKey="nombre" cx="50%" cy="50%" outerRadius={80} label={({ nombre, percent }) => `${nombre} ${(percent * 100).toFixed(0)}%`}>
                      {distGastos.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatearMoneda(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-md">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800">Listado del Balance</h3>
              <div className="flex gap-2">
                {['todas', 'ingreso', 'egreso'].map((n) => (
                  <button key={n} onClick={() => setNaturaleza(n)} className={`px-2 py-1 text-xs rounded ${naturaleza === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    {n === 'todas' ? 'Todo' : n === 'ingreso' ? 'Ingresos' : 'Egresos'}
                  </button>
                ))}
              </div>
            </div>
            {movimientos.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No hay movimientos en el periodo seleccionado</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Detalle</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {movimientos.map((m) => {
                      const nat = m.tipo_movimiento?.naturaleza?.trim()?.toLowerCase();
                      const esIngreso = nat === 'ingreso';
                      return (
                        <tr key={m.id_movimiento} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatearFecha(m.fecha_movimiento)}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${esIngreso ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {m.tipo_movimiento?.nombre_tipo_movimiento || (esIngreso ? 'Ingreso' : 'Egreso')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{m.detalle || '-'}</td>
                          <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${esIngreso ? 'text-green-600' : 'text-red-600'}`}>
                            {esIngreso ? '+' : '-'}{formatearMoneda(m.monto)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
