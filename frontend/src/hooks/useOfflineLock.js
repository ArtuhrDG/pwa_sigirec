import useOfflineStore from '../context/offlineStore';

const MODULOS_SOLO_LECTURA = ['comuneros', 'motivos', 'directiva', 'consolidacion', 'parametros'];

export function useOfflineLock(modulo) {
  const isOnline = useOfflineStore((s) => s.isOnline);
  const bloqueado = !isOnline && MODULOS_SOLO_LECTURA.includes(modulo);
  return bloqueado;
}

export function useOnlineOnly() {
  const isOnline = useOfflineStore((s) => s.isOnline);
  return isOnline;
}
