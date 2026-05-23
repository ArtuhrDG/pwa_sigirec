import { useState, useEffect } from 'react';
import { obtenerResumenMisCuentas, listarDeudasPersonales } from '../services/servicioMisCuentas';
import { jsPDF } from 'jspdf';

const descargarPDFAporte = (aporte, idx) => {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Comprobante de Aporte', 20, 30);
  doc.setFontSize(10);
  doc.text(`Fecha: ${new Date(aporte.fecha).toLocaleDateString()}`, 20, 45);
  doc.text(`Motivo: ${aporte.motivo}`, 20, 55);
  doc.text(`Tipo: ${aporte.tipo}`, 20, 65);
  doc.text(`Monto: $${Number(aporte.monto).toFixed(2)}`, 20, 75);
  doc.text(`Comprobante #${idx + 1}`, 20, 90);
  doc.save(`aporte_${idx + 1}_${Date.now()}.pdf`);
};

const descargarPDFDeuda = (deuda) => {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Comprobante de Deuda', 20, 30);
  doc.setFontSize(10);
  doc.text(`Tipo: ${deuda.tipo_deuda?.nombre_tipo_deuda || '-'}`, 20, 45);
  doc.text(`Motivo: ${deuda.motivo || 'Sin motivo'}`, 20, 55);
  doc.text(`Monto: $${Number(deuda.monto_total).toFixed(2)}`, 20, 65);
  doc.text(`Estado: ${deuda.estado}`, 20, 75);
  doc.text(`Fecha: ${new Date(deuda.fecha_deuda || deuda.createdAt).toLocaleDateString()}`, 20, 85);
  doc.save(`deuda_${deuda.id_deuda}.pdf`);
};

export default function PaginaMisCuentas() {
  const [resumen, setResumen] = useState(null);
  const [deudas, setDeudas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [vista, setVista] = useState('resumen');
  const [filtroDeudas, setFiltroDeudas] = useState('todos');

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    if (vista === 'deudas') cargarDeudas();
  }, [filtroDeudas, vista]);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const res = await obtenerResumenMisCuentas();
      setResumen(res.datos);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setCargando(false);
    }
  };

  const cargarDeudas = async () => {
    try {
      const res = await listarDeudasPersonales(filtroDeudas);
      setDeudas(res.datos || []);
    } catch { }
  };

  const formatearMoneda = (v) => `$${Number(v).toFixed(2)}`;

  if (cargando) {
    return <div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  if (error && !resumen) {
    return <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>;
  }

  const a = resumen?.aportes;
  const d = resumen?.deudas;

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Mis Finanzas</h1>
        <p className="text-gray-600">Consulta tus aportes y estado de deudas</p>
      </div>

      {resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-green-100 text-sm font-medium mb-1">Aportes Pagados</p>
            <p className="text-xl font-bold">{formatearMoneda(a?.total || 0)}</p>
            <p className="text-xs text-green-100">{a?.cantidad || 0} aportes</p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-blue-100 text-sm font-medium mb-1">Deudas Pagadas</p>
            <p className="text-xl font-bold">{formatearMoneda(d?.pagadas?.total || 0)}</p>
            <p className="text-xs text-blue-100">{d?.pagadas?.cantidad || 0} deudas</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-orange-100 text-sm font-medium mb-1">Deudas Pendientes</p>
            <p className="text-xl font-bold">{formatearMoneda(d?.pendientes?.total || 0)}</p>
            <p className="text-xs text-orange-100">{d?.pendientes?.cantidad || 0} deudas</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button onClick={() => setVista('resumen')} className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${vista === 'resumen' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              Resumen
            </button>
            <button onClick={() => setVista('aportes')} className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${vista === 'aportes' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              Mis Aportes ({a?.cantidad || 0})
            </button>
            <button onClick={() => setVista('deudas')} className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${vista === 'deudas' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              Mis Deudas ({(d?.pendientes?.cantidad || 0) + (d?.pagadas?.cantidad || 0)})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {vista === 'resumen' && (
            <div className="text-gray-600">
              <p>Bienvenido a tu panel financiero personal. Aquí puedes consultar el resumen de todos tus aportes realizados y el estado de tus deudas.</p>
            </div>
          )}

          {vista === 'aportes' && (
            a?.detalles?.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No hay aportes registrados</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Motivo</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {a?.detalles?.map((ap, i) => (
                      <tr key={ap.id || i} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{new Date(ap.fecha).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-sm">{ap.motivo}</td>
                        <td className="px-6 py-4 text-sm">{ap.tipo}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600 text-right">{formatearMoneda(ap.monto)}</td>
                        <td className="px-6 py-4 text-center">
                          <button onClick={() => descargarPDFAporte(ap, i)} className="text-blue-600 hover:text-blue-800 text-xs font-medium underline">PDF</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {vista === 'deudas' && (
            <div>
              <div className="mb-4 flex gap-2">
                {['todos', 'pendiente', 'pagada'].map((est) => (
                  <button key={est} onClick={() => setFiltroDeudas(est)} className={`px-4 py-2 text-sm rounded-lg ${filtroDeudas === est ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {est === 'todos' ? 'Todas' : est === 'pendiente' ? 'Pendientes' : 'Pagadas'}
                  </button>
                ))}
              </div>
              {deudas.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No hay deudas</p>
              ) : (
                <div className="space-y-2">
                  {deudas.map((d) => (
                    <div key={d.id_deuda} className="flex justify-between items-center bg-gray-50 rounded-lg p-4">
                      <div>
                        <p className="font-medium text-gray-900">{d.tipo_deuda?.nombre_tipo_deuda}</p>
                        <p className="text-sm text-gray-500">{d.motivo || 'Sin motivo'}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold text-red-600">{formatearMoneda(d.monto_total)}</p>
                          <span className={`text-xs px-2 py-1 rounded-full ${d.estado === 'pendiente' ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}`}>
                            {d.estado}
                          </span>
                        </div>
                        <button onClick={() => descargarPDFDeuda(d)} className="text-blue-600 hover:text-blue-800 text-xs font-medium underline">PDF</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
