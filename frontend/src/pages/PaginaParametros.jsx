import { useState, useEffect } from 'react';
import { listarParametros, actualizarParametro } from '../services/servicioParametros';

export default function PaginaParametros() {
  const [parametros, setParametros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editando, setEditando] = useState(null);
  const [valorEdit, setValorEdit] = useState('');

  const cargar = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await listarParametros();
      setParametros(res.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar parámetros');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleGuardar = async (id) => {
    try {
      setError('');
      await actualizarParametro(id, valorEdit);
      setSuccess('Parámetro actualizado');
      setEditando(null);
      cargar();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar');
    }
  };

  const getDescripcion = (clave) => {
    const docs = {
      'login.max_intentos': 'Intentos de login antes del bloqueo temporal',
      'login.minutos_bloqueo': 'Duración del bloqueo temporal (minutos)',
      'notif.intervalo_meses': 'Frecuencia de notificaciones periódicas (meses)',
      'notif.umbral_deudas': 'Deudas acumuladas para notificación urgente',
      'multa.valor_incumplimiento_directivo': 'Valor multa automática por incumplimiento directivo ($)',
      'periodo.dias_min_cierre': 'Días mínimos de periodo antes de poder cerrar',
    };
    return docs[clave] || '';
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Parámetros del Sistema</h1>
        <p className="text-gray-600">Configuración general del sistema</p>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      {loading ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="space-y-3">
          {parametros.map((p) => (
            <div key={p.id_parametro} className="bg-white rounded-lg shadow-md p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <code className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{p.clave}</code>
                  </div>
                  <p className="text-sm text-gray-500 mb-3">{getDescripcion(p.clave)}</p>
                  {editando === p.id_parametro ? (
                    <div className="flex items-center gap-2">
                      <input type="text" value={valorEdit} onChange={(e) => setValorEdit(e.target.value)}
                        className="w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <button type="button" onClick={() => handleGuardar(p.id_parametro)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">Guardar</button>
                      <button type="button" onClick={() => setEditando(null)}
                        className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50">Cancelar</button>
                    </div>
                  ) : (
                    <p className="text-lg font-bold text-gray-800">{p.valor}</p>
                  )}
                </div>
                {editando !== p.id_parametro && (
                  <button type="button" onClick={() => { setEditando(p.id_parametro); setValorEdit(p.valor); }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50">Editar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
