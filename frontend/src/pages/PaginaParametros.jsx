import { useState, useEffect } from 'react';
import { listarParametros, actualizarParametro } from '../services/servicioParametros';
import { IconoEditar, IconoCheck, IconoCerrar } from '../utils/iconos';

const descripciones = {
  'login.max_intentos': 'Número máximo de intentos de inicio de sesión permitidos antes de bloquear la cuenta temporalmente.',
  'login.minutos_bloqueo': 'Tiempo en minutos que dura el bloqueo de una cuenta después de exceder los intentos permitidos.',
  'notif.intervalo_meses': 'Frecuencia en meses con la que se envían notificaciones periódicas recordando pagos pendientes.',
  'notif.umbral_deudas': 'Cantidad de deudas acumuladas que disparan una notificación urgente al comunero.',
  'multa.valor_incumplimiento_directivo': 'Valor en dólares de la multa automática generada por incumplimiento de un directivo.',
  'periodo.dias_min_cierre': 'Cantidad mínima de días que debe tener un periodo de gestión antes de permitir su cierre.',
};

const getCategoria = (clave) => clave.split('.')[0];

const CATEGORIAS = {
  login: { label: 'Autenticación', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  notif: { label: 'Notificaciones', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  multa: { label: 'Multas', color: 'bg-red-50 text-red-700 border-red-200' },
  periodo: { label: 'Periodo de Gestión', color: 'bg-green-50 text-green-700 border-green-200' },
};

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
      setEditando(null);
      await cargar();
      setSuccess('Parámetro actualizado exitosamente');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar el parámetro');
    }
  };

  if (loading && parametros.length === 0) {
    return (
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Parámetros del Sistema</h1>
          <p className="text-gray-600">Configuración general del sistema</p>
        </div>
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Parámetros del Sistema</h1>
        <p className="text-gray-600">Configuración general del sistema</p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-red-500 inline-block flex-shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <IconoCheck className="text-green-600 flex-shrink-0" size={18} />
          {success}
        </div>
      )}

      {parametros.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No hay parámetros configurados</p>
        </div>
      ) : (
        <div className="space-y-4">
          {parametros.map((p) => {
            const cat = CATEGORIAS[getCategoria(p.clave)] || { label: 'General', color: 'bg-gray-50 text-gray-700 border-gray-200' };
            const editandoActual = editando === p.id_parametro;

            return (
              <div key={p.id_parametro} className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <code className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-semibold tracking-wide">{p.clave}</code>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${cat.color}`}>
                          {cat.label}
                        </span>
                      </div>

                      <p className="text-sm text-gray-500 mb-3 leading-relaxed">{p.descripcion || descripciones[p.clave] || ''}</p>

                      {editandoActual ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={valorEdit}
                            onChange={(e) => setValorEdit(e.target.value)}
                            className="w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleGuardar(p.id_parametro)}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5"
                          >
                            <IconoCheck size={16} />
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditando(null)}
                            className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1.5"
                          >
                            <IconoCerrar size={16} />
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-3">
                          <span className="text-2xl font-bold text-gray-800">{p.valor}</span>
                          {p.fecha_actualizacion && (
                            <span className="text-[11px] text-gray-400">
                              Actualizado: {new Date(p.fecha_actualizacion).toLocaleDateString('es-EC', {
                                year: 'numeric', month: 'short', day: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {!editandoActual && (
                      <button
                        type="button"
                        onClick={() => { setEditando(p.id_parametro); setValorEdit(p.valor); }}
                        className="flex-shrink-0 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <IconoEditar size={16} />
                        Editar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
