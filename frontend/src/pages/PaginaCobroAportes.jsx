import { useState, useEffect, useCallback } from 'react';
import useAuthStore from '../context/authStore';
import { listarPendientes, registrarPagoAporte, registrarNoPagoAporte } from '../services/servicioAportes';
import syncQueueService from '../services/syncQueueService';
import useNetworkStatus from '../hooks/useNetworkStatus';
import { IconoCerrar, IconoChevron, IconoBusqueda } from '../utils/iconos';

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
  const [busquedaComunero, setBusquedaComunero] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [tipoContribucion, setTipoContribucion] = useState('economico');
  const [detalleMaterial, setDetalleMaterial] = useState('');

  const idSector = usuario?.id_sector;

  const calcularMonto = (motivo, comunero) => {
    if (!motivo.monto_base) return null;
    const factor = motivo.aplica_por_medidor ? (comunero?.cantidad_medidores || 1) : 1;
    return Number(motivo.monto_base) * factor;
  };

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
    cerrarModal();
    setTimeout(() => setSuccess(''), 4000);
  };

  const cerrarModal = () => {
    setModalPago(null);
    setMetodoPago('efectivo');
    setReferencia('');
    setMotivoNoPago('');
    setTipoContribucion('economico');
    setDetalleMaterial('');
  };

  const handlePagar = async () => {
    if (!modalPago) return;
    const datos = {
      id_motivo_aporte: modalPago.id_motivo_aporte,
      id_comunero: modalPago.id_comunero,
      metodo_pago: metodoPago,
      referencia: referencia || undefined,
    };
    if (tipoContribucion === 'material') {
      datos.tipo_contribucion = 'material';
      datos.detalle_contribucion = detalleMaterial || undefined;
      datos.metodo_pago = undefined;
    }

    if (!navigator.onLine) {
      await guardarOffline('pagar', datos);
      return;
    }

    try {
      setLoading(true);
      await registrarPagoAporte(datos);
      setSuccess(tipoContribucion === 'material' ? 'Aporte no económico registrado exitosamente' : 'Pago registrado exitosamente');
      cerrarModal();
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
      cerrarModal();
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  const totalStats = {
    pendientes: motivos.reduce((s, m) => s + (m.pendientes?.length || 0), 0),
    registrados: motivos.reduce((s, m) => s + (m.registrados?.length || 0), 0),
  };

  if (!idSector) {
    return <div className="text-center py-12 text-gray-600">No tienes un sector asignado</div>;
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Cobro de Aportes</h1>
          <p className="text-gray-600">Registra los pagos de los comuneros de tu sector</p>
        </div>
        <button onClick={cargarDatos} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm">
          Actualizar lista
        </button>
      </div>

      {modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 flex items-center gap-3">
          <div className="text-amber-700 font-medium">Modo sin conexión</div>
          <div className="flex-1 text-sm text-amber-700">
            Los registros se guardarán localmente y se sincronizarán automáticamente al recuperar la conexión.
            {pendientes > 0 && ` (${pendientes} operaciones pendientes de sincronizar)`}
          </div>
          <button onClick={cargarDatos} className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-lg text-sm transition-colors">Reintentar</button>
        </div>
      )}

      {!isOnline && !modoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-300 rounded-lg p-4 text-amber-700 text-sm">
          Sin conexión a internet. Al registrar acciones se guardarán localmente.
        </div>
      )}

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-red-100 text-sm font-medium mb-1">Pendientes</p>
          <p className="text-2xl font-bold">{totalStats.pendientes}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-green-100 text-sm font-medium mb-1">Registrados</p>
          <p className="text-2xl font-bold">{totalStats.registrados}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Buscar comunero..." value={busquedaComunero} onChange={(e) => setBusquedaComunero(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
          </div>
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm">
            <option value="todos">Todos</option>
            <option value="pendientes">Solo pendientes</option>
            <option value="completados">Completados</option>
          </select>
        </div>
      </div>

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
          {motivos.map((motivo, idx) => {
            const pendientesFiltrados = (motivo.pendientes || []).filter((p) => {
              if (busquedaComunero) {
                const q = busquedaComunero.toLowerCase();
                if (!`${p.nombres} ${p.apellidos} ${p.cedula}`.toLowerCase().includes(q)) return false;
              }
              return true;
            });
            const registradosFiltrados = (motivo.registrados || []).filter((p) => {
              if (busquedaComunero) {
                const q = busquedaComunero.toLowerCase();
                if (!`${p.nombres} ${p.apellidos} ${p.cedula}`.toLowerCase().includes(q)) return false;
              }
              return true;
            });
            if (filtroEstado === 'pendientes' && pendientesFiltrados.length === 0) return null;
            if (filtroEstado === 'completados' && registradosFiltrados.length === 0) return null;

            return (
              <div key={idx} className="bg-white rounded-lg shadow-md overflow-hidden">
                <button
                  onClick={() => setMotivoExpandido(motivoExpandido === idx ? null : idx)}
                  className="w-full px-6 py-4 flex justify-between items-center hover:bg-gray-50 transition-colors"
                >
                  <div className="text-left">
                    <h3 className="text-lg font-bold text-gray-800">{motivo.titulo}</h3>
                    <div className="flex items-center gap-2 flex-wrap mt-1">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">{motivo.tipo_aporte}</span>
                      {motivo.es_voluntario && <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">Voluntario</span>}
                      {motivo.aplica_por_medidor && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Por medidor</span>}
                      {motivo.monto_base && <span className="text-xs text-gray-500">${Number(motivo.monto_base).toFixed(2)}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        <span className="text-red-600">{pendientesFiltrados.length} pendientes</span>
                        {' | '}
                        <span className="text-green-600">{registradosFiltrados.length} registrados</span>
                      </p>
                    </div>
                    <IconoChevron className={`transition-transform duration-200 ${motivoExpandido === idx ? 'rotate-180' : ''}`} size={24} />
                  </div>
                </button>

                {motivoExpandido === idx && (
                  <div className="border-t px-6 py-4">
                    <div className="mb-4">
                      <label className="text-sm font-semibold text-gray-700">Pendientes ({pendientesFiltrados.length})</label>
                      {pendientesFiltrados.length === 0 ? (
                        <p className="text-green-600 text-sm mt-1">No hay comuneros pendientes</p>
                      ) : (
                        <div className="space-y-2 mt-2">
                          {pendientesFiltrados.map((p) => {
                            const montoTotal = calcularMonto(motivo, p);
                            return (
                              <div key={p.id_comunero} className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
                                <div>
                                  <p className="font-medium text-gray-800">{p.nombres} {p.apellidos}</p>
                                  <p className="text-xs text-gray-500">{p.cedula} - {p.sector}{motivo.aplica_por_medidor ? ` (${p.cantidad_medidores} medidor${p.cantidad_medidores !== 1 ? 'es' : ''})` : ''}</p>
                                  {montoTotal !== null && <p className="text-xs text-blue-600 font-medium">${montoTotal.toFixed(2)}</p>}
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => { setModalPago({ ...p, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, aplica_por_medidor: motivo.aplica_por_medidor, es_voluntario: motivo.es_voluntario, monto_calculado: montoTotal, accion: 'pagar' }); setTipoContribucion('economico'); setDetalleMaterial(''); setMetodoPago('efectivo'); setReferencia(''); }}
                                    className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors"
                                  >
                                    Pagar
                                  </button>
                                  {!motivo.es_voluntario && (
                                    <button
                                      onClick={() => { setModalPago({ ...p, id_motivo_aporte: motivo.id_motivo_aporte, monto_base: motivo.monto_base, aplica_por_medidor: motivo.aplica_por_medidor, es_voluntario: motivo.es_voluntario, monto_calculado: montoTotal, accion: 'no-pagar' }); setMotivoNoPago(''); }}
                                      className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-lg transition-colors"
                                    >
                                      No Pagó
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {registradosFiltrados.length > 0 && (
                      <div>
                        <label className="text-sm font-semibold text-gray-700">Registrados ({registradosFiltrados.length})</label>
                        <div className="space-y-2 mt-2">
                          {registradosFiltrados.map((p) => (
                            <div key={p.id_comunero} className="flex justify-between items-center bg-green-50 rounded-lg p-3">
                              <div>
                                <p className="font-medium text-gray-800">{p.nombres} {p.apellidos}</p>
                                <p className="text-xs text-gray-500">{p.cedula} - {p.sector}</p>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                p.tipo_contribucion === 'pago' ? 'bg-green-200 text-green-800' :
                                p.tipo_contribucion === 'deuda' ? 'bg-red-200 text-red-800' :
                                p.tipo_contribucion === 'material' ? 'bg-blue-200 text-blue-800' :
                                'bg-gray-200 text-gray-800'
                              }`}>
                                {p.tipo_contribucion === 'pago' ? 'Pagado' :
                                 p.tipo_contribucion === 'deuda' ? 'En deuda' :
                                 p.tipo_contribucion === 'material' ? 'Material' : 'Exceptuado'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalPago && modalPago.accion === 'pagar' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Registrar Pago</h2>
              <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            {modalPago.monto_calculado !== null ? (
              <p className="text-lg font-bold text-blue-600 mb-4">
                Monto: ${modalPago.monto_calculado.toFixed(2)}
                {modalPago.aplica_por_medidor && ` (${Number(modalPago.monto_base).toFixed(2)} × ${modalPago.cantidad_medidores || 1} medidor${(modalPago.cantidad_medidores || 1) !== 1 ? 'es' : ''})`}
              </p>
            ) : (
              modalPago.es_voluntario && <p className="text-sm text-purple-600 mb-4">Aporte voluntario — puede ser económico o no económico (materiales).</p>
            )}

            {modalPago.es_voluntario && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de contribución</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTipoContribucion('economico')} className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${tipoContribucion === 'economico' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
                    Económico
                  </button>
                  <button type="button" onClick={() => setTipoContribucion('material')} className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${tipoContribucion === 'material' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
                    No económico
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {tipoContribucion === 'material' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Detalle del aporte *</label>
                  <textarea value={detalleMaterial} onChange={(e) => setDetalleMaterial(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={3} placeholder="Ej: Entregó 5 bloques de cemento" required />
                </div>
              ) : (
                <>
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
                </>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={cerrarModal} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handlePagar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Registrando...' : tipoContribucion === 'material' ? 'Registrar Aporte' : 'Confirmar Pago'}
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
              <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
            </div>
            <p className="text-gray-600 mb-1">
              Comunero: <span className="font-semibold">{modalPago.nombres} {modalPago.apellidos}</span>
            </p>
            {modalPago.monto_calculado !== null && (
              <p className="text-lg font-bold text-orange-600 mb-2">
                Monto: ${modalPago.monto_calculado.toFixed(2)}
                {modalPago.aplica_por_medidor && ` (${Number(modalPago.monto_base).toFixed(2)} × ${modalPago.cantidad_medidores || 1} medidor${(modalPago.cantidad_medidores || 1) !== 1 ? 'es' : ''})`}
              </p>
            )}
            <p className="text-sm text-orange-600 mb-4">Se generará una deuda por el monto del aporte.</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Motivo (opcional)</label>
              <textarea value={motivoNoPago} onChange={(e) => setMotivoNoPago(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: No tiene dinero en este momento" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={cerrarModal} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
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
