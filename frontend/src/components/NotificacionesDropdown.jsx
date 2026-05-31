import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { listarNotificaciones, contarNoLeidas, marcarLeida } from '../services/servicioNotificaciones';

export default function NotificacionesDropdown() {
  const [notis, setNotis] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const cargar = async () => {
    try {
      const [notisRes, countRes] = await Promise.all([listarNotificaciones(), contarNoLeidas()]);
      setNotis((notisRes.datos || []).slice(0, 10));
      setNoLeidas(countRes.datos?.no_leidas || 0);
    } catch { }
  };

  useEffect(() => {
    cargar();
    const interval = setInterval(cargar, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleClickNoti = async (n) => {
    if (!n.leida) {
      await marcarLeida(n.id_notificacion);
      cargar();
    }
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setAbierto(!abierto)} className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" aria-label="Notificaciones">
        <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {noLeidas > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full size-5 flex items-center justify-center font-bold">{noLeidas > 9 ? '9+' : noLeidas}</span>
        )}
      </button>

      {abierto && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md sm:absolute sm:top-full sm:left-auto sm:right-0 sm:translate-x-0 sm:w-80 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
          <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800">Notificaciones</h3>
            {noLeidas > 0 && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{noLeidas} nuevas</span>}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notis.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No hay notificaciones</p>
            ) : (
              notis.map((n) => (
                <div
                  key={n.id_notificacion}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleClickNoti(n)}
                  onKeyDown={(e) => e.key === 'Enter' && handleClickNoti(n)}
                  className={`px-4 py-3 border-b border-gray-100 cursor-pointer transition-colors ${!n.leida ? 'bg-blue-50 hover:bg-blue-100' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <p className={`text-sm ${n.leida ? 'text-gray-700' : 'text-gray-900 font-medium'}`}>{n.titulo}</p>
                    {!n.leida && <span className="size-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{n.mensaje}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(n.fecha_envio).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-gray-200">
            <button type="button" onClick={() => { setAbierto(false); navigate('/notificaciones'); }} className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium">
              Ver todas las notificaciones
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
