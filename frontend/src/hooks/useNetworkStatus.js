import { useState, useEffect, useCallback } from 'react';
import syncQueueService from '../services/syncQueueService';

export default function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendientes, setPendientes] = useState(0);
  const [lastSync, setLastSync] = useState(null);

  const actualizarPendientes = useCallback(async () => {
    const count = await syncQueueService.contarPendientes();
    setPendientes(count);
  }, []);

  const sincronizar = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);
    try {
      const resultado = await syncQueueService.sincronizarTodo();
      setLastSync(new Date());
      await actualizarPendientes();
      if (resultado.sincronizados > 0 || resultado.fallidos > 0) {
        return resultado;
      }
    } catch (err) {
      console.error('Error en sincronización:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, actualizarPendientes]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      await sincronizar();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    actualizarPendientes();

    const interval = setInterval(() => {
      if (navigator.onLine) sincronizar();
    }, 5 * 60 * 1000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [sincronizar, actualizarPendientes]);

  return { isOnline, isSyncing, pendientes, lastSync, sincronizar, actualizarPendientes };
}
