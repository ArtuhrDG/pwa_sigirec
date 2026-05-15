import { useState, useEffect } from 'react';
import { obtenerDashboard, obtenerMovimientosRecientes } from '../services/servicioDashboard';
import useAuthStore from '../context/authStore';

export default function PaginaDashboard() {
  const usuario = useAuthStore((s) => s.usuario);
  const [data, setData] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [dashRes, movRes] = await Promise.all([obtenerDashboard(), obtenerMovimientosRecientes()]);
      setData(dashRes.datos);
      setMovimientos(movRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const resumen = data?.resumen;

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
        <p className="text-gray-600">Resumen económico de la comunidad</p>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}

      {resumen && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
              <p className="text-green-100 text-sm font-medium mb-1">Total Ingresos</p>
              <p className="text-3xl font-bold">${resumen.total_ingresos.toFixed(2)}</p>
            </div>
            <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-lg p-6 text-white">
              <p className="text-red-100 text-sm font-medium mb-1">Total Gastos</p>
              <p className="text-3xl font-bold">${resumen.total_gastos.toFixed(2)}</p>
            </div>
            <div className={`bg-gradient-to-br rounded-lg shadow-lg p-6 text-white ${resumen.saldo >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'}`}>
              <p className="text-opacity-90 text-sm font-medium mb-1">Saldo Actual</p>
              <p className="text-3xl font-bold">${resumen.saldo.toFixed(2)}</p>
            </div>
          </div>

          {data?.comunero && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Mis Aportes</h3>
                <p className="text-3xl font-bold text-green-600">{data.comunero.aportes_pagados}</p>
                <p className="text-sm text-gray-500">aportes realizados</p>
              </div>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Mis Deudas Pendientes</h3>
                <p className="text-3xl font-bold text-red-600">${data.comunero.monto_deudas_pendientes.toFixed(2)}</p>
                <p className="text-sm text-gray-500">{data.comunero.deudas_pendientes} deudas</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-md">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800">Movimientos Recientes</h3>
            </div>
            {movimientos.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No hay movimientos recientes</div>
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
                    {movimientos.map((m) => (
                      <tr key={m.id_movimiento} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(m.fecha_movimiento).toLocaleDateString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${m.tipo_movimiento?.naturaleza === 'I' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {m.tipo_movimiento?.nombre_tipo_movimiento || (m.tipo_movimiento?.naturaleza === 'I' ? 'Ingreso' : 'Egreso')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{m.detalle || '-'}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${m.tipo_movimiento?.naturaleza === 'I' ? 'text-green-600' : 'text-red-600'}`}>
                          {m.tipo_movimiento?.naturaleza === 'I' ? '+' : '-'}${Number(m.monto).toFixed(2)}
                        </td>
                      </tr>
                    ))}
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
