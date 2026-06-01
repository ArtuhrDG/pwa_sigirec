// =============================================================================
// SIGIREC PWA - Store Global de Estado Offline (Zustand)
// =============================================================================
// Gestiona el estado de conexión, sincronización y caché de datos
// de forma centralizada para toda la aplicación.
// =============================================================================

import { create } from 'zustand';
import syncQueueService from '../services/syncQueueService';
import cacheService from '../services/cacheService';

const useOfflineStore = create((set, get) => ({
  // Estado de conexión
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

  // Estado de sincronización
  isSyncing: false,
  pendientes: 0,
  resumenPendientes: { aportes: 0, multas: 0, movimientos: 0, otros: 0, total: 0 },
  ultimaSync: null,
  resultadoSync: null, // { sincronizados, fallidos, conflictos }

  // Estado de datos cacheados
  datosDesdeCache: false,
  antiguedadCache: '',

  // =========================================================================
  // Acciones
  // =========================================================================

  /**
   * Inicializa los listeners de eventos de red
   * Llamar una vez al montar la aplicación
   */
  inicializar: () => {
    const handleOnline = async () => {
      set({ isOnline: true });
      // Auto-sincronizar al recuperar conexión
      await get().sincronizar();
    };

    const handleOffline = () => {
      set({ isOnline: false });
    };

    // Escuchar mensajes del Service Worker (Background Sync)
    const handleSWMessage = (event) => {
      if (event.data?.tipo === 'BACKGROUND_SYNC') {
        get().sincronizar();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    navigator.serviceWorker?.addEventListener('message', handleSWMessage);

    // Actualizar conteo de pendientes al iniciar
    get().actualizarPendientes();

    // Limpiar caché antiguo al iniciar
    cacheService.limpiarCacheAntiguo();

    // Sincronización periódica cada 5 minutos
    const intervalId = setInterval(() => {
      if (navigator.onLine) get().sincronizar();
    }, 5 * 60 * 1000);

    // Retornar función de limpieza
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      navigator.serviceWorker?.removeEventListener('message', handleSWMessage);
      clearInterval(intervalId);
    };
  },

  /**
   * Ejecuta la sincronización batch de operaciones pendientes
   */
  sincronizar: async () => {
    const { isSyncing } = get();
    if (!navigator.onLine || isSyncing) return null;

    set({ isSyncing: true });
    try {
      const resultado = await syncQueueService.sincronizarTodo();
      set({
        ultimaSync: new Date(),
        resultadoSync: resultado,
      });
      await get().actualizarPendientes();
      return resultado;
    } catch (error) {
      console.error('[OfflineStore] Error en sincronización:', error);
      return null;
    } finally {
      set({ isSyncing: false });
    }
  },

  /**
   * Actualiza el conteo y resumen de operaciones pendientes
   */
  actualizarPendientes: async () => {
    try {
      const pendientes = await syncQueueService.contarPendientes();
      const resumen = await syncQueueService.obtenerResumen();
      set({ pendientes, resumenPendientes: resumen });
    } catch (error) {
      console.warn('[OfflineStore] Error al actualizar pendientes:', error);
    }
  },

  /**
   * Marca que los datos actuales se están mostrando desde caché
   */
  setDatosDesdeCache: (timestamp) => {
    if (timestamp) {
      set({
        datosDesdeCache: true,
        antiguedadCache: cacheService.obtenerAntiguedad(timestamp),
      });
    } else {
      set({ datosDesdeCache: false, antiguedadCache: '' });
    }
  },

  /**
   * Limpia el indicador de datos cacheados
   */
  limpiarIndicadorCache: () => {
    set({ datosDesdeCache: false, antiguedadCache: '' });
  },

  /**
   * Limpia el resultado de la última sincronización (para ocultar el banner de éxito)
   */
  limpiarResultadoSync: () => {
    set({ resultadoSync: null });
  },

  /**
   * Verifica si hay pendientes antes de cerrar sesión
   * @returns {boolean} true si es seguro cerrar sesión
   */
  esSeguroCerrarSesion: () => {
    return get().pendientes === 0;
  },

  /**
   * Limpia toda la data local al cerrar sesión
   */
  limpiarAlCerrarSesion: async () => {
    await cacheService.limpiarTodo();
    // No limpiar pendientes_sync si hay datos no sincronizados
    // (el usuario ya fue advertido antes de llegar aquí)
    set({
      datosDesdeCache: false,
      antiguedadCache: '',
      resultadoSync: null,
      pendientes: 0,
      resumenPendientes: { aportes: 0, multas: 0, movimientos: 0, otros: 0, total: 0 },
    });
  },
}));

export default useOfflineStore;
