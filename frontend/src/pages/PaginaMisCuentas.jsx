import { useState, useEffect, useCallback, useMemo } from 'react';
import { obtenerResumenMisCuentas, listarAportesPersonales, listarMultasPersonales } from '../services/servicioMisCuentas';
import useAuthStore from '../context/authStore';
import { jsPDF } from 'jspdf';

const drawLogo = (doc, x, y, w, h, label, color) => {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(label, x + w / 2, y + h / 2 + 3, { align: 'center' });
};

const generarComprobantePDF = (item, tipo, usuarioNombre) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pgW = 210;
  const margen = 20;
  const anchoLogo = 38;
  const altoLogo = 11;

  // Encabezado — logos dibujados
  drawLogo(doc, margen, 12, anchoLogo, altoLogo, 'SIGIREC', [30, 64, 175]);
  drawLogo(doc, pgW - margen - anchoLogo, 12, anchoLogo, altoLogo, 'COMUNIDAD', [5, 150, 105]);

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0);
  doc.text('Comunidad San Antonio', pgW / 2, 20, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Parroquia San Luis, Riobamba', pgW / 2, 27, { align: 'center' });
  doc.text('Vía Riobamba - Macas', pgW / 2, 33, { align: 'center' });

  // Línea separadora
  doc.setDrawColor(200);
  doc.line(margen, 40, pgW - margen, 40);

  // Título
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('COMPROBANTE DE PAGO', pgW / 2, 52, { align: 'center' });

  // Tipo
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(tipo === 'aporte' ? 'Aporte Económico' : 'Multa Comunitaria', pgW / 2, 60, { align: 'center' });

  // Cuadro de detalles
  const yStart = 70;
  const col1 = margen + 5;
  const col2 = margen + 65;
  let y = yStart;

  doc.setDrawColor(220);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margen, y, pgW - 2 * margen, 5, 2, 2, 'F');
  y += 2;

  const fila = (label, value) => {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(label, col1, y + 4);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value), col2, y + 4);
    y += 7;
  };

  fila('Motivo:', item.motivo || item.tipo_multa || '-');
  fila('Monto:', `$${Number(item.monto || 0).toFixed(2)}`);
  if (tipo === 'aporte') {
    fila('Tipo:', item.tipo_aporte || '-');
    fila('Método de pago:', item.metodo_pago || '-');
  }
  fila('Fecha de registro:', item.fecha_registro ? new Date(item.fecha_registro).toLocaleDateString() : (item.fecha_multa ? new Date(item.fecha_multa).toLocaleDateString() : '-'));
  fila('Registrado por:', item.registrado_por || 'Sistema');

  // Línea
  y += 3;
  doc.setDrawColor(200);
  doc.line(margen, y, pgW - margen, y);

  // Mensaje de confirmación
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 163, 74);
  doc.text('✓ Pago confirmado', pgW / 2, y, { align: 'center' });
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text('Este comprobante certifica que el pago ha sido registrado exitosamente en el sistema SIGIREC.', pgW / 2, y + 6, { align: 'center' });

  // Pie de página
  doc.setTextColor(150);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  const fechaGen = new Date().toLocaleString();
  doc.text(`Generado por: ${usuarioNombre} — ${fechaGen}`, pgW / 2, 285, { align: 'center' });
  doc.text('SIGIREC v1.0 — Sistema de Gestión Integral de la Comunidad San Antonio', pgW / 2, 290, { align: 'center' });

  doc.save(`${tipo}_${item.id || Date.now()}.pdf`);
};

const formatearMoneda = (v) => `$${Number(v).toFixed(2)}`;

export default function PaginaMisCuentas() {
  const usuario = useAuthStore((s) => s.usuario);
  const [resumen, setResumen] = useState(null);
  const [aportes, setAportes] = useState([]);
  const [multas, setMultas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [vista, setVista] = useState('resumen');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const cargarResumen = useCallback(async () => {
    try {
      setCargando(true);
      const res = await obtenerResumenMisCuentas();
      setResumen(res.datos);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally { setCargando(false); }
  }, []);

  const cargarAportes = useCallback(async () => {
    try {
      const res = await listarAportesPersonales(filtroEstado);
      setAportes(res.datos || []);
    } catch {}
  }, [filtroEstado]);

  const cargarMultas = useCallback(async () => {
    try {
      const res = await listarMultasPersonales(filtroEstado);
      setMultas(res.datos || []);
    } catch {}
  }, [filtroEstado]);

  useEffect(() => { cargarResumen(); }, [cargarResumen]);
  useEffect(() => { if (vista === 'aportes') cargarAportes(); }, [vista, cargarAportes]);
  useEffect(() => { if (vista === 'multas') cargarMultas(); }, [vista, cargarMultas]);

  const stats = useMemo(() => {
    if (!resumen) return null;
    const a = resumen.aportes;
    const m = resumen.multas;
    return {
      aportes_pagados: a?.pagados?.cantidad || 0,
      aportes_total: a?.pagados?.total || 0,
      aportes_pendientes: a?.pendientes?.cantidad || 0,
      multas_pendientes: m?.pendientes || 0,
      multas_completadas: m?.completadas || 0,
    };
  }, [resumen]);

  if (cargando && !resumen) {
    return <div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Mis Contribuciones</h1>
        <p className="text-gray-600">Consulta tus aportes y multas registradas</p>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-green-100 text-sm font-medium mb-1">Aportes Pagados</p>
            <p className="text-xl font-bold">{formatearMoneda(stats.aportes_total)}</p>
            <p className="text-xs text-green-100">{stats.aportes_pagados} aportes</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-orange-100 text-sm font-medium mb-1">Aportes Pendientes</p>
            <p className="text-xl font-bold">{stats.aportes_pendientes}</p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-blue-100 text-sm font-medium mb-1">Multas Completadas</p>
            <p className="text-xl font-bold">{stats.multas_completadas}</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-md p-4 text-white">
            <p className="text-orange-100 text-sm font-medium mb-1">Multas Pendientes</p>
            <p className="text-xl font-bold">{stats.multas_pendientes}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex">
            {['resumen', 'aportes', 'multas'].map((tab) => (
              <button key={tab} onClick={() => { setVista(tab); setFiltroEstado('todos'); }}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${vista === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                {tab === 'resumen' ? 'Resumen' : tab === 'aportes' ? `Mis Aportes` : 'Mis Multas'}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {vista === 'resumen' && (
            <div className="text-gray-600">
              <p>Bienvenido a tu panel de contribuciones personales. Aquí puedes consultar todos tus aportes realizados y el estado de tus multas.</p>
              {stats && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <h4 className="font-semibold text-green-800 mb-2">Aportes</h4>
                    <p className="text-sm text-green-700">Pagados: <strong>{stats.aportes_pagados}</strong> — ${Number(stats.aportes_total || 0).toFixed(2)}</p>
                    <p className="text-sm text-green-700">Pendientes: <strong>{stats.aportes_pendientes}</strong></p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <h4 className="font-semibold text-blue-800 mb-2">Multas</h4>
                    <p className="text-sm text-blue-700">Completadas: <strong>{stats.multas_completadas}</strong></p>
                    <p className="text-sm text-blue-700">Pendientes: <strong>{stats.multas_pendientes}</strong></p>
                  </div>
                </div>
              )}
            </div>
          )}

          {vista === 'aportes' && (
            <div>
              <div className="mb-4 flex gap-2">
                {[
                  { key: 'todos', label: 'Todos' },
                  { key: 'pendientes', label: 'Pendientes' },
                  { key: 'completados', label: 'Completados' },
                ].map((f) => (
                  <button key={f.key} onClick={() => setFiltroEstado(f.key)}
                    className={`px-4 py-2 text-sm rounded-lg ${filtroEstado === f.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
              {aportes.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No hay aportes</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Motivo</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Comprobante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {aportes.map((ap) => (
                        <tr key={ap.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm">{ap.motivo}</td>
                          <td className="px-6 py-4 text-sm">{ap.tipo_aporte}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600 text-right">{formatearMoneda(ap.monto)}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              ap.estado === 'pagado' ? 'bg-green-100 text-green-800' :
                              ap.estado === 'exceptuado' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {ap.estado === 'pagado' ? 'Pagado' : ap.estado === 'exceptuado' ? 'Exceptuado' : 'Pendiente'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            {ap.estado === 'pagado' ? (
                              <button onClick={() => { setError(''); try { generarComprobantePDF(ap, 'aporte', usuario?.nombre_usuario); } catch (e) { setError('Error al generar PDF: ' + e.message); } }}
                                className="text-blue-600 hover:text-blue-800 text-xs font-medium underline">
                                PDF
                              </button>
                            ) : (
                              <span className="text-gray-400 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {vista === 'multas' && (
            <div>
              <div className="mb-4 flex gap-2">
                {[
                  { key: 'todos', label: 'Todas' },
                  { key: 'pendientes', label: 'Pendientes' },
                  { key: 'completados', label: 'Completadas' },
                ].map((f) => (
                  <button key={f.key} onClick={() => setFiltroEstado(f.key)}
                    className={`px-4 py-2 text-sm rounded-lg ${filtroEstado === f.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
              {multas.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No hay multas</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Motivo</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Comprobante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {multas.map((m) => (
                        <tr key={m.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm">{m.tipo_multa}</td>
                          <td className="px-6 py-4 text-sm">{m.motivo || '-'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-red-600 text-right">{formatearMoneda(m.monto)}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              m.estado === 'pagado' || m.estado === 'consolidado' ? 'bg-green-100 text-green-800' :
                              m.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {m.estado === 'pagado' ? 'Pagado' : m.estado === 'consolidado' ? 'Consolidado' : m.estado === 'exceptuado' ? 'Exceptuado' : 'Pendiente'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            {['pagado', 'consolidado'].includes(m.estado) ? (
                              <button onClick={() => { setError(''); try { generarComprobantePDF(m, 'multa', usuario?.nombre_usuario); } catch (e) { setError('Error al generar PDF: ' + e.message); } }}
                                className="text-blue-600 hover:text-blue-800 text-xs font-medium underline">
                                PDF
                              </button>
                            ) : (
                              <span className="text-gray-400 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
