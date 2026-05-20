import { useState, useEffect, useCallback } from 'react';
import useAuthStore from '../context/authStore';
import { listarPendientes, registrarPagoAporte, registrarNoPagoAporte } from '../services/servicioAportes';
import syncQueueService from '../services/syncQueueService';
import useNetworkStatus from '../hooks/useNetworkStatus';
import { IconoCerrar, IconoChevron } from '../utils/iconos';

export default function PaginaCobroAportes() {
  const usuario = useAuthStore((s) => s.usuario);
  const { isOnline, pendientes } = useNetworkStatus();
  const [motivos, setMotivos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modoOffline, setModoOffline] = useState(false);
  const [motivoExpandido, setMotivoExpandido] = useState(null);
  const [modalPago, setModalPago] = useState(null);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [referencia, setReferencia] = useState('');
  const [motivoNoPago, setMotivoNoPago] = useState('');

  const idSector = usuario?.id_sector;

  const cargarDatos = useCallback(async () => {
    if (!idSector) return;
    try {
      setLoading(true);
      setError('');
      setModoOffline(false);
      const res = await listarPendientes(idSector);
      setMotivos(res.datos || []);
    } catch (err) {
      if (!navigator.onLine) {
        setModoOffline(true);
        setError('');
      } else {
        setError(err.response?.data?.mensaje || 'Error al cargar pendientes');
      }
    } finally {
      setLoading(false);
    }
  }, [idSector]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const guardarOffline = async (accion, datos) => {
    await syncQueueService.encolar({
      accion: 'POST',
      modulo: 'aportes',
      url: accion === 'pagar' ? '/aportes/pagar' : '/aportes/no-pagar',
      datos,
    });
    setSuccess('Guardado localmente. Se sincronizará cuando tengas conexión.');
    setModalPago(null);
    setMetodoPago('efectivo');
    setReferencia('');
    setMotivoNoPago('');
    setTimeout(() => setSuccess(''), 4000);
  };

  const handlePagar = async () => {
    if (!modalPago) return;
    const datos = {
      id_motivo_aporte: modalPago.id_motivo_aporte,
      id_comunero: modalPago.id_comunero,
      metodo_pago: metodoPago,
      referencia: referencia || undefined,
    };

    if (!navigator.onLine) {
      await guardarOffline('pagar', datos);
      return;
    }

    try {
      setLoading(true);
      await registrarPagoAporte(datos);
      setSuccess('Pago registrado exitosamente');
      setModalPago(null);
      setMetodoPago('efectivo');
      setReferencia('');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar pago');
    } finally {
      setLoading(false);
    }
  };

  const handleNoPagar = async () => {
    if (!modalPago) return;
    const datos = {
      id_motivo_aporte: modalPago.id_motivo_aporte,
      id_comunero: modalPago.id_comunero,
      motivo: motivoNoPago || undefined,
    };

    if (!navigator.onLine) {
      await guardarOffline('no-pagar', datos);
      return;
    }

    try {
      setLoading(true);
      await registrarNoPagoAporte(datos);
      setSuccess('Registrado exitosamente');
      setModalPago(null);
      setMotivoNoPago('');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  if (!idSector) {
    return <div className="text-center py-12 text-gray-600">No tienes un sector asignado</div>;
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Cobro de Aportes</h1>
        <p className="text-gray-600">Registra los pagos de los comuneros de tu sector</p>
      </div>

      {modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-center gap-3">
          <div className="text-amber-700 font-medium">Modo sin conexión</div>
          <div className="flex-1 text-sm text-amber-700">
            Los registros se guardarán localmente y se sincronizarán automáticamente al recuperar la conexión.
            {pendientes > 0 && ` (${pendientes} operaciones pendientes de sincronizar)`}
          </div>
          <button onClick={cargarDatos} className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-lg text-sm transition-colors">
            Reintentar
          </button>
        </div>
      )}

      {!isOnline && !modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 text-amber-700 text-sm">
          Sin conexión a internet. Al registrar acciones se guardarán localmente.
        </div>
      )}

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <button onClick={cargarDatos} className="mb-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm">
        Actualizar lista
      </button>

      {loading && motivos.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : motivos.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No hay aportes pendientes para tu sector</p>
        </div>
      ) : (
        <div className="space-y-4">
          {motivos.map((motivo, idx) => (
            <div key={idx} className="bg-white rounded-lg shadow-md overflow-hidden">
              <button
                onClick={() => setMotivoExpandido(motivoExpandido === idx ? null : idx)}
                className="w-full px-6 py-4 flex justify-between items-center hover:bg-gray-50 transition-colors"
              >
                <div className="text-left">
                  <h3 className="text-lg font-bold text-gray-800">{motivo.titulo}</h3>
                  <p className="text-sm text-gray-600">
                    {motivo.tipo_aporte} {motivo.monto_base ? `- $${motivo.monto_base.toFixed(2)}` : '- Voluntario'}
                    {motivo.es_voluntario && ' (Voluntario)'}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium">
                      <span className="text-red-600">{motivo.pendientes?.length || 0} pendientes</span>
                      {' | '}
                      <span className="text-green-600">{motivo.registrados?.length || 0} registrados</span>
                    </p>
                  </div>
                  <IconoChevron className={`transition-transform duration-200 ${motivoExpandido === idx ? 'rotate-180' : ''}`} size={24} />
                </div>
              </button>

              {motivoExpandido === idx && (
                <div className="border-t px-6 py-4">
                  {motivo.pendientes?.length === 0 ? (
                    <p className="text-green-600 font-medium">Todos los comuneros han sido registrados</p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-700 mb-2">Comuneros pendientes:</p>
                      {motivo.pendientes.map((p) => (
                        <div key={p.id_comunero} className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
                          <div>
                            <p className="font-medium text-gray-800">{p.nombres} {p.apellidos}</p>
                            <p className="text-xs text-gray-500">{p.cedula} - {p.sector}</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setModalPago({ ...p, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, aplica_por_medidor: motivo.aplica_por_medidor, accion: 'pagar' }); setMetodoPago('efectivo'); setReferencia(''); }}
                              className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors"
                            >
                              Pagar
                            </button>
                            {!motivo.es_voluntario && (
                              <button
                                onClick={() => { setModalPago({ ...p, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, aplica_por_medidor: motivo.aplica_por_medidor, accion: 'no-pagar' }); setMotivoNoPago(''); }}
                                className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-lg transition-colors"
                              >
                                No Pagó
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalPago && modalPago.accion === 'pagar' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Registrar Pago</h2>
              <button onClick={() => setModalPago(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            {modalPago.monto_base && (
              <p className="text-lg font-bold text-blue-600 mb-4">
                Monto a cobrar: ${Number(modalPago.monto_base).toFixed(2)}{modalPago.aplica_por_medidor ? ' × medidores' : ''}
              </p>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Método de Pago</label>
                <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="deposito">Depósito</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Referencia (opcional)</label>
                <input type="text" value={referencia} onChange={(e) => setReferencia(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Número de referencia" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalPago(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handlePagar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Registrando...' : 'Confirmar Pago'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalPago && modalPago.accion === 'no-pagar' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Registrar No Pago</h2>
              <button onClick={() => setModalPago(null)} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            {modalPago.monto_base && (
              <p className="text-lg font-bold text-orange-600 mb-2">
                Monto: ${Number(modalPago.monto_base).toFixed(2)}{modalPago.aplica_por_medidor ? ' × medidores' : ''}
              </p>
            )}
            <p className="text-sm text-orange-600 mb-4">Se generará una deuda por el monto del aporte.</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Motivo (opcional)</label>
              <textarea value={motivoNoPago} onChange={(e) => setMotivoNoPago(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: No tiene dinero en este momento" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalPago(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleNoPagar} disabled={loading} className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Registrando...' : 'Confirmar No Pago'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
