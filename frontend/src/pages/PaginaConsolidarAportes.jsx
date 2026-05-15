import { useState, useEffect, useCallback } from 'react';
import { listarPendientesConsolidar, consolidarAportes, listarHistorialConsolidaciones } from '../services/servicioAportes';
import { IconoCerrar } from '../utils/iconos';

export default function PaginaConsolidarAportes() {
  const [grupos, setGrupos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [vista, setVista] = useState('pendientes');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalConfirm, setModalConfirm] = useState(null);
  const [observaciones, setObservaciones] = useState('');

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      if (vista === 'pendientes') {
        const res = await listarPendientesConsolidar();
        setGrupos(res.datos || []);
      } else {
        const res = await listarHistorialConsolidaciones();
        setHistorial(res.datos || []);
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [vista]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const handleConsolidar = async () => {
    if (!modalConfirm) return;
    try {
      setLoading(true);
      const res = await consolidarAportes(modalConfirm.id_tipo_aporte, observaciones);
      setSuccess(res.mensaje || 'Consolidación exitosa');
      setModalConfirm(null);
      setObservaciones('');
      cargarDatos();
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
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Consolidación de Aportes</h1>
        <p className="text-gray-600">Agrupa los pagos de aportes y regístralos como ingresos</p>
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
        loading && grupos.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : grupos.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600">No hay pagos pendientes de consolidar</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {grupos.map((g, idx) => (
              <div key={idx} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{g.tipo_aporte}</h3>
                    <p className="text-sm text-gray-600">{g.cantidad} pagos - Total: ${g.monto_total.toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => { setModalConfirm(g); setObservaciones(''); }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                  >
                    Consolidar
                  </button>
                </div>
                {g.registros?.length > 0 && (
                  <div className="border-t pt-3">
                    <p className="text-xs font-medium text-gray-500 mb-2 uppercase">Detalle de pagos:</p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {g.registros.map((r, i) => (
                        <div key={i} className="flex justify-between text-sm text-gray-600">
                          <span>{r.comunero}</span>
                          <span className="font-medium">${r.monto.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {vista === 'historial' && (
        loading && historial.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : historial.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600">No hay consolidaciones registradas</p>
          </div>
        ) : (
          <div className="space-y-4">
            {historial.map((h, idx) => (
              <div key={idx} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-sm text-gray-500">{new Date(h.fecha).toLocaleDateString()}</p>
                    <h3 className="text-lg font-bold text-gray-800">${h.monto_total.toFixed(2)}</h3>
                    <p className="text-sm text-gray-600">{h.detalle}</p>
                  </div>
                  <span className="text-sm text-gray-500">{h.cantidad} registros</span>
                </div>
                <p className="text-xs text-gray-500">Consolidado por: {h.consolidado_por || 'Sistema'}</p>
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
              Vas a consolidar <span className="font-semibold">{modalConfirm.cantidad} pagos</span> de{' '}
              <span className="font-semibold">{modalConfirm.tipo_aporte}</span> por un total de{' '}
              <span className="font-semibold">${modalConfirm.monto_total.toFixed(2)}</span>
            </p>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Observaciones (opcional)</label>
              <textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Consolidación mensual" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalConfirm(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleConsolidar} disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Consolidando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
