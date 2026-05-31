import { useState, useEffect } from 'react';
import { listarNotificaciones, contarNoLeidas, marcarLeida, marcarTodasLeidas } from '../services/servicioNotificaciones';
import usePushSubscription from '../hooks/usePushSubscription';

export default function PaginaNotificaciones() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { estado, verificarYSubscribir, desubscribir } = usePushSubscription();

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [notisRes, countRes] = await Promise.all([listarNotificaciones(), contarNoLeidas()]);
      setNotificaciones(notisRes.datos || []);
      setNoLeidas(countRes.datos?.no_leidas || 0);
    } catch (err) {
      setError('Error al cargar notificaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleMarcarLeida = async (id) => {
    await marcarLeida(id);
    cargarDatos();
  };

  const handleMarcarTodas = async () => {
    await marcarTodasLeidas();
    cargarDatos();
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Notificaciones</h1>
          <p className="text-gray-600">{noLeidas > 0 ? `Tienes ${noLeidas} notificaciones sin leer` : 'No hay notificaciones nuevas'}</p>
        </div>
        <div className="flex gap-2">
          {noLeidas > 0 && (
            <button type="button" onClick={handleMarcarTodas} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors">
              Marcar todas como leídas
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-800">Notificaciones push</p>
            <p className="text-xs text-gray-500">
              {estado === 'activo' ? 'Recibirás notificaciones en tu dispositivo' :
               estado === 'no-soportado' ? 'Tu navegador no soporta notificaciones push' :
               estado === 'denegado' ? 'Notificaciones bloqueadas. Cambia esto en la configuración de tu navegador.' :
               estado === 'solicitando' ? 'Solicitando permiso...' :
               'Recibe alertas sobre aportes, multas y novedades'}
            </p>
          </div>
          {estado === 'activo' ? (
            <button type="button" onClick={desubscribir} className="px-3 py-1.5 text-sm bg-red-100 text-red-700 hover:bg-red-200 rounded-lg">Desactivar</button>
          ) : estado === 'inactivo' ? (
            <button type="button" onClick={verificarYSubscribir} className="px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg">Activar</button>
          ) : null}
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}

      {loading ? (
        <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : notificaciones.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center"><p className="text-gray-600">No hay notificaciones</p></div>
      ) : (
        <div className="space-y-3">
          {notificaciones.map((n) => (
            <div
              key={n.id_notificacion}
              className={`bg-white rounded-lg shadow-md p-4 cursor-pointer transition-colors ${!n.leida ? 'border-l-4 border-blue-500 bg-blue-50' : 'hover:bg-gray-50'}`}
              onClick={() => !n.leida && handleMarcarLeida(n.id_notificacion)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className={`font-semibold ${n.leida ? 'text-gray-700' : 'text-gray-900'}`}>{n.titulo}</h3>
                  <p className="text-sm text-gray-600 mt-1">{n.mensaje}</p>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <p className="text-xs text-gray-400">{new Date(n.fecha_envio).toLocaleString()}</p>
                  {!n.leida && <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mt-1" />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
