import { useState, useEffect, useCallback } from 'react';
import { listarPendientesConsolidacion, consolidarMultas, consolidarAportes, listarHistorialConsolidacion } from '../services/servicioConsolidacion';
import { IconoCerrar } from '../utils/iconos';

function ChevronDown() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function ChevronUp() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
    </svg>
  );
}

function GrupoCard({ grupo, onConsolidar }) {
  const [expandido, setExpandido] = useState(false);
  const esMulta = grupo.tipo === 'multa';

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <button onClick={() => setExpandido(!expandido)} className="flex-1 text-left">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${esMulta ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                {esMulta ? 'Multa' : 'Aporte'}
              </span>
              <h3 className="text-lg font-bold text-gray-800">{grupo.nombre}</h3>
              <span className="text-sm text-gray-500 font-medium">{grupo.anio}</span>
            </div>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <span className="font-semibold text-gray-900">${grupo.total.toFixed(2)}</span>
              <span>{grupo.cantidad} pago{grupo.cantidad !== 1 ? 's' : ''}</span>
              {grupo.sectores?.length > 0 && <span>{grupo.sectores.length} sector{grupo.sectores.length !== 1 ? 'es' : ''}</span>}
            </div>
          </button>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => onConsolidar(grupo)} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors">
              Consolidar
            </button>
            <button onClick={() => setExpandido(!expandido)} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              {expandido ? <ChevronUp /> : <ChevronDown />}
            </button>
          </div>
        </div>
      </div>

      {expandido && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 space-y-4">
          {grupo.sectores?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Recaudado por Sector</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {grupo.sectores.map((s, i) => (
                  <div key={i} className="bg-white rounded-lg border border-gray-200 p-3">
                    <p className="text-sm font-medium text-gray-800">{s.nombre}</p>
                    <p className="text-xs text-gray-500">{s.cantidad} pago{s.cantidad !== 1 ? 's' : ''}</p>
                    <p className="text-sm font-semibold text-gray-900">${s.total.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {grupo.exceptuados?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-yellow-600 uppercase mb-2">Excepciones de pago</h4>
              <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-3">
                {grupo.exceptuados.map((e, i) => (
                  <p key={i} className="text-sm text-yellow-800">{e.nombre} — {e.sector}{e.detalle ? ` (${e.detalle})` : ''}</p>
                ))}
              </div>
            </div>
          )}

          {grupo.comuneros?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Comuneros ({grupo.comuneros.length})</h4>
              <div className="bg-white rounded-lg border border-gray-200 max-h-48 overflow-y-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Comunero</th>
                      <th className="px-3 py-2 text-left">Sector</th>
                      <th className="px-3 py-2 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {grupo.comuneros.map((c, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-800">{c.nombre}</td>
                        <td className="px-3 py-2 text-gray-500">{c.sector}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900">${c.monto.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PaginaConsolidacion() {
  const [multas, setMultas] = useState([]);
  const [aportes, setAportes] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [vista, setVista] = useState('pendientes');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalConfirm, setModalConfirm] = useState(null);

  const cargarPendientes = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await listarPendientesConsolidacion();
      if (res?.datos) {
        setMultas(res.datos.multas || []);
        setAportes(res.datos.aportes || []);
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar pendientes');
    } finally {
      setLoading(false);
    }
  }, []);

  const cargarHistorial = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await listarHistorialConsolidacion();
      setHistorial(res?.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar historial');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (vista === 'pendientes') cargarPendientes();
    else cargarHistorial();
  }, [vista, cargarPendientes, cargarHistorial]);

  const handleConsolidar = async () => {
    if (!modalConfirm) return;
    try {
      setLoading(true);
      const esMulta = modalConfirm.tipo === 'multa';
      const res = esMulta
        ? await consolidarMultas(modalConfirm.id_grupo, modalConfirm.anio)
        : await consolidarAportes(modalConfirm.id_grupo, modalConfirm.anio);
      setSuccess(res.mensaje || 'Consolidación exitosa');
      setModalConfirm(null);
      cargarPendientes();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al consolidar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Consolidación de Ingresos</h1>
        <p className="text-gray-600">Agrupa pagos de multas y aportes, y regístralos como ingresos en los movimientos de la comunidad</p>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="flex gap-2 mb-6">
        <button onClick={() => setVista('pendientes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vista === 'pendientes' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Pendientes de Consolidar
        </button>
        <button onClick={() => setVista('historial')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vista === 'historial' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Historial
        </button>
      </div>

      {vista === 'pendientes' && (
        loading && multas.length === 0 && aportes.length === 0 ? (
          <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
        ) : (
          <div className="space-y-8">
            {multas.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
                  Multas pendientes ({multas.length})
                </h2>
                <div className="space-y-3">
                  {multas.map((g, i) => (
                    <GrupoCard key={`m-${i}`} grupo={g} onConsolidar={(g) => setModalConfirm(g)} />
                  ))}
                </div>
              </section>
            )}

            {aportes.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                  Aportes pendientes ({aportes.length})
                </h2>
                <div className="space-y-3">
                  {aportes.map((g, i) => (
                    <GrupoCard key={`a-${i}`} grupo={g} onConsolidar={(g) => setModalConfirm(g)} />
                  ))}
                </div>
              </section>
            )}

            {multas.length === 0 && aportes.length === 0 && !loading && (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <p className="text-gray-600">No hay pagos pendientes de consolidar</p>
              </div>
            )}
          </div>
        )
      )}

      {vista === 'historial' && (
        loading && historial.length === 0 ? (
          <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
        ) : historial.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay consolidaciones registradas</p></div>
        ) : (
          <div className="space-y-3">
            {historial.map((h, i) => (
              <div key={i} className="bg-white rounded-lg shadow-md p-5 border border-gray-200">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-gray-500">{new Date(h.fecha).toLocaleDateString()}</p>
                    <h3 className="text-lg font-bold text-gray-800">${h.monto_total.toFixed(2)}</h3>
                    <p className="text-sm text-gray-600">{h.detalle}</p>
                    <p className="text-xs text-gray-400 mt-1">{h.tipo}</p>
                  </div>
                  <span className="text-xs text-gray-500">{h.consolidado_por}</span>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {modalConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Confirmar Consolidación</h2>
              <button onClick={() => setModalConfirm(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-2">
              Vas a consolidar <span className="font-semibold">{modalConfirm.cantidad} pago{modalConfirm.cantidad !== 1 ? 's' : ''}</span> de{' '}
              <span className="font-semibold">{modalConfirm.nombre}</span> ({modalConfirm.anio}) por{' '}
              <span className="font-semibold">${modalConfirm.total.toFixed(2)}</span>
            </p>
            <p className="text-sm text-gray-500">
              Se registrará como ingreso en movimientos con el detalle:{' '}
              <span className="font-medium text-gray-700">
                {modalConfirm.tipo === 'multa' ? `Multas ${modalConfirm.nombre} ${modalConfirm.anio}` : `Aporte ${modalConfirm.nombre} ${modalConfirm.anio}`}
              </span>
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalConfirm(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleConsolidar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Consolidando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
