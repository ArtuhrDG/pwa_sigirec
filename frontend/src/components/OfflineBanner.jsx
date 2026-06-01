// =============================================================================
// SIGIREC PWA - Banner de Estado Offline
// =============================================================================
// Muestra indicadores visuales del estado de conexión, sincronización
// y datos cacheados. Se integra en el layout principal de la app.
// =============================================================================

import { useState } from 'react';
import useOfflineStore from '../context/offlineStore';
import syncQueueService from '../services/syncQueueService';

export default function OfflineBanner() {
  const {
    isOnline,
    isSyncing,
    pendientes,
    resumenPendientes,
    datosDesdeCache,
    antiguedadCache,
    resultadoSync,
    sincronizar,
    limpiarResultadoSync,
  } = useOfflineStore();

  const [mostrarDetalle, setMostrarDetalle] = useState(false);
  const [detallesPendientes, setDetallesPendientes] = useState([]);

  const cargarDetalles = async () => {
    if (!mostrarDetalle) {
      const detalles = await syncQueueService.listarPendientesDetallado();
      setDetallesPendientes(detalles);
    }
    setMostrarDetalle(!mostrarDetalle);
  };

  // No mostrar nada si todo está bien
  if (isOnline && !isSyncing && pendientes === 0 && !datosDesdeCache && !resultadoSync) {
    return null;
  }

  return (
    <div className="space-y-0">
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BANNER: Sin Conexión */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex-shrink-0 size-7 bg-amber-100 rounded-full flex items-center justify-center">
              <svg className="size-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M18.364 5.636a9 9 0 010 12.728M5.636 5.636a9 9 0 000 12.728M15.536 8.464a5 5 0 010 7.072M8.464 8.464a5 5 0 000 7.072" />
                <line x1="4" y1="4" x2="20" y2="20" strokeWidth={2} strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-800">Sin conexión — Modo Offline</p>
              <p className="text-[10px] text-amber-600 truncate">Los cambios se guardarán localmente y se sincronizarán automáticamente</p>
            </div>
          </div>
          {pendientes > 0 && (
            <button
              type="button"
              onClick={cargarDetalles}
              className="flex-shrink-0 text-[10px] font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-full transition-colors"
            >
              {pendientes} pendiente{pendientes !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BANNER: Sincronizando */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {isSyncing && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex items-center gap-2.5">
          <div className="size-4 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin flex-shrink-0" />
          <p className="text-xs font-medium text-blue-700">
            Sincronizando {pendientes} operación{pendientes !== 1 ? 'es' : ''} pendiente{pendientes !== 1 ? 's' : ''}…
          </p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BANNER: Resultado de Sincronización */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {resultadoSync && !isSyncing && (resultadoSync.sincronizados > 0 || resultadoSync.conflictos > 0) && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg className="size-4 text-emerald-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-xs text-emerald-700">
              {resultadoSync.sincronizados > 0 && (
                <span className="font-semibold">{resultadoSync.sincronizados} sincronizado{resultadoSync.sincronizados !== 1 ? 's' : ''}</span>
              )}
              {resultadoSync.conflictos > 0 && (
                <span className="text-amber-600 ml-1">· {resultadoSync.conflictos} ya registrado{resultadoSync.conflictos !== 1 ? 's' : ''}</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={limpiarResultadoSync}
            className="text-emerald-400 hover:text-emerald-600 transition-colors p-0.5"
            aria-label="Cerrar"
          >
            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BANNER: Pendientes de Sincronización (cuando online) */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {isOnline && !isSyncing && pendientes > 0 && !resultadoSync && (
        <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <svg className="size-4 text-indigo-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-xs text-indigo-700 truncate">
              <span className="font-semibold">{pendientes}</span> registro{pendientes !== 1 ? 's' : ''} pendiente{pendientes !== 1 ? 's' : ''} de sincronización
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={cargarDetalles}
              className="text-[10px] font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              {mostrarDetalle ? 'Ocultar' : 'Ver'}
            </button>
            <button
              type="button"
              onClick={sincronizar}
              className="text-[10px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-full transition-colors"
            >
              Sincronizar
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BANNER: Datos desde Caché */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {datosDesdeCache && (
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-1.5 flex items-center gap-2">
          <svg className="size-3.5 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-[10px] text-slate-500">
            Mostrando datos guardados {antiguedadCache}
          </p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PANEL DESPLEGABLE: Detalle de Operaciones Pendientes */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {mostrarDetalle && detallesPendientes.length > 0 && (
        <div className="bg-white border-b border-slate-200 px-4 py-3 max-h-48 overflow-y-auto">
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Operaciones Pendientes de Sincronización
          </h4>
          <div className="space-y-1.5">
            {detallesPendientes.map((op) => (
              <div
                key={op.id}
                className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg ${
                  op.estado === 'fallido'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`size-1.5 rounded-full flex-shrink-0 ${
                    op.estado === 'fallido' ? 'bg-red-400' : 'bg-amber-400'
                  }`} />
                  <span className="truncate">{op.descripcion}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0 text-[10px]">
                  {op.estado === 'fallido' && (
                    <span className="text-red-500 font-medium">Error</span>
                  )}
                  {op.intentos > 0 && (
                    <span className="text-slate-400">({op.intentos} intento{op.intentos !== 1 ? 's' : ''})</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
