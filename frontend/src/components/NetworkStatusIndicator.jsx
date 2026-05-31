import useNetworkStatus from '../hooks/useNetworkStatus';

export default function NetworkStatusIndicator() {
  const { isOnline, isSyncing, pendientes, lastSync, sincronizar } = useNetworkStatus();

  if (isOnline && pendientes === 0 && !isSyncing) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!isOnline && (
        <div className="bg-amber-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 text-sm">
          <div className="size-2 bg-red-400 rounded-full animate-pulse" />
          Sin conexión
          {pendientes > 0 && <span className="font-medium">({pendientes})</span>}
        </div>
      )}

      {isSyncing && (
        <div className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 text-sm">
          <div className="animate-spin size-4 border-2 border-white border-t-transparent rounded-full" />
          Sincronizando...
        </div>
      )}

      {isOnline && pendientes > 0 && !isSyncing && (
        <button
          type="button"
          onClick={sincronizar}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 text-sm transition-colors"
        >
          Sincronizar ({pendientes})
        </button>
      )}

      {isOnline && pendientes === 0 && lastSync && !isSyncing && (
        <div className="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg text-xs">
          Sincronizado: {lastSync.toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}
