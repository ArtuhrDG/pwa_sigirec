import { useState, useEffect, useCallback } from 'react';
import { listarPendientesConsolidacion, consolidarMultas, consolidarAportes } from '../services/servicioConsolidacion';
import { IconoCerrar } from '../utils/iconos';
import { useOfflineLock } from '../hooks/useOfflineLock';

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

function BadgeTipo({ valor }) {
  const esDinero = (valor || '').toLowerCase() === 'dinero';
  return (
    <span className={`ml-1 px-1.5 py-0.5 rounded text-xs ${esDinero ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
      {esDinero ? '$' : 'material'}
    </span>
  );
}

function GrupoCard({ grupo, onConsolidar, mostrarConsolidar, bloqueadoOffline }) {
  const [expandido, setExpandido] = useState(false);
  const esMulta = grupo.tipo === 'multa';

  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden border ${mostrarConsolidar ? 'border-gray-200' : 'border-green-200'}`}>
      <div className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <button type="button" onClick={() => setExpandido(!expandido)} className="flex-1 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${esMulta ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                {esMulta ? 'Multa' : 'Aporte'}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-800 break-words">{grupo.nombre}</h3>
              <span className="text-xs sm:text-sm text-gray-500 font-medium">{grupo.anio}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs sm:text-sm text-gray-600">
              <span className="font-semibold text-gray-900">${grupo.total.toFixed(2)}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-gray-300 hidden sm:inline" />
              <span>{grupo.cantidad} pago{grupo.cantidad !== 1 ? 's' : ''}</span>
              {grupo.sectores?.length > 0 && (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300 hidden sm:inline" />
                  <span>{grupo.sectores.length} sector{grupo.sectores.length !== 1 ? 'es' : ''}</span>
                </>
              )}
            </div>
          </button>
          <div className="flex items-center justify-between sm:justify-end gap-2 flex-shrink-0 border-t pt-3 sm:border-t-0 sm:pt-0 border-gray-100">
            {mostrarConsolidar ? (
              <button type="button" onClick={() => onConsolidar(grupo)} disabled={bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="w-full sm:w-auto px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors text-center disabled:opacity-50 disabled:cursor-not-allowed">
                Consolidar
              </button>
            ) : (
              <span className="w-full sm:w-auto text-center px-3 py-1.5 bg-green-50 text-green-700 text-xs sm:text-sm font-semibold rounded-lg">Consolidado</span>
            )}
            <button type="button" onClick={() => setExpandido(!expandido)} className="p-2 text-gray-400 hover:text-gray-600 transition-colors" aria-label="Expandir">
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
                      <th className="px-3 py-2 text-center">Tipo</th>
                      <th className="px-3 py-2 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {grupo.comuneros.map((c, i) => {
                      const esDinero = (c.tipo_contribucion || '').toLowerCase() === 'dinero';
                      return (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-3 py-2 text-gray-800">
                            {c.nombre}
                            {!esDinero && <div className="text-xs text-gray-400 mt-0.5">{c.detalle || 'Material'}</div>}
                          </td>
                          <td className="px-3 py-2 text-gray-500">{c.sector}</td>
                          <td className="px-3 py-2 text-center"><BadgeTipo valor={c.tipo_contribucion} /></td>
                          <td className={`px-3 py-2 text-right font-medium ${esDinero ? 'text-gray-900' : 'text-gray-400'}`}>
                            {esDinero ? `$${c.monto.toFixed(2)}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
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
  const [filtroEstado, setFiltroEstado] = useState('pendientes');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalConfirm, setModalConfirm] = useState(null);
  const bloqueadoOffline = useOfflineLock('consolidacion');

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await listarPendientesConsolidacion(filtroEstado);
      if (res?.datos) {
        setMultas(res.datos.multas || []);
        setAportes(res.datos.aportes || []);
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [filtroEstado]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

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
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al consolidar');
    } finally {
      setLoading(false);
    }
  };

  const mostrarConsolidar = filtroEstado === 'pendientes';

  return (
    <div className="container mx-auto px-4 py-6">

      {bloqueadoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>Modo offline — solo consulta disponible en este módulo</span>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Consolidación de Ingresos</h1>
        <p className="text-gray-600">Agrupa pagos de multas y aportes, y regístralos como ingresos en los movimientos de la comunidad</p>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="flex gap-2 mb-6">
        <button type="button" onClick={() => setFiltroEstado('pendientes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroEstado === 'pendientes' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Pendientes
        </button>
        <button type="button" onClick={() => setFiltroEstado('consolidados')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filtroEstado === 'consolidados' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Consolidados
        </button>
      </div>

      {loading && multas.length === 0 && aportes.length === 0 ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="space-y-8">
          {multas.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
                Multas ({multas.length})
              </h2>
              <div className="space-y-3">
                {multas.map((g, i) => (
                  <GrupoCard key={`m-${i}`} grupo={g} onConsolidar={(g) => setModalConfirm(g)} mostrarConsolidar={mostrarConsolidar} bloqueadoOffline={bloqueadoOffline} />
                ))}
              </div>
            </section>
          )}

          {aportes.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                Aportes ({aportes.length})
              </h2>
              <div className="space-y-3">
                {aportes.map((g, i) => (
                  <GrupoCard key={`a-${i}`} grupo={g} onConsolidar={(g) => setModalConfirm(g)} mostrarConsolidar={mostrarConsolidar} bloqueadoOffline={bloqueadoOffline} />
                ))}
              </div>
            </section>
          )}

          {multas.length === 0 && aportes.length === 0 && !loading && (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <p className="text-gray-600">
                {filtroEstado === 'pendientes' ? 'No hay pagos pendientes de consolidar' : 'No hay consolidaciones registradas'}
              </p>
            </div>
          )}
        </div>
      )}

      {modalConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Confirmar Consolidación</h2>
              <button type="button" onClick={() => setModalConfirm(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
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
              <button type="button" onClick={() => setModalConfirm(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button type="button" onClick={handleConsolidar} disabled={loading || bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Consolidando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
