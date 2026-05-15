import { useState, useEffect } from 'react';
import { obtenerDirectiva, listarCandidatos, listarHistorialPeriodos, reemplazarMiembro, cambioCompleto, cerrarPeriodo } from '../services/servicioDirectiva';
import { listarComuneros } from '../services/servicioComuneros';
import { IconoCerrar } from '../utils/iconos';

const CARGOS_DIRECTIVA = [
  { cargo: 'presidente', label: 'Presidente' },
  { cargo: 'tesorero', label: 'Tesorero' },
  { cargo: 'secretario', label: 'Secretario' },
];

export default function PaginaDirectiva() {
  const [directiva, setDirectiva] = useState(null);
  const [candidatos, setCandidatos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [historialExpandido, setHistorialExpandido] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal reemplazar
  const [modalReemplazar, setModalReemplazar] = useState(null);
  const [nuevoId, setNuevoId] = useState('');
  const [motivoReemplazo, setMotivoReemplazo] = useState('');

  // Modal asignar roles (individual)
  const [modalAsignar, setModalAsignar] = useState(false);
  const [nuevosCargos, setNuevosCargos] = useState([
    { cargo: 'presidente', id_usuario: '' },
    { cargo: 'tesorero', id_usuario: '' },
    { cargo: 'secretario', id_usuario: '' },
  ]);
  const [vocales, setVocales] = useState([{ id_usuario: '' }]);
  const [comuneros, setComuneros] = useState([]);

  // Modal cambio completo (crea nuevo periodo)
  const [modalCambio, setModalCambio] = useState(false);
  const [cargosCambio, setCargosCambio] = useState([
    { cargo: 'presidente', id_usuario: '' },
    { cargo: 'tesorero', id_usuario: '' },
    { cargo: 'secretario', id_usuario: '' },
  ]);
  const [vocalesCambio, setVocalesCambio] = useState([{ id_usuario: '' }]);

  // Modal cerrar periodo
  const [modalCerrar, setModalCerrar] = useState(false);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [dirRes, canRes, histRes] = await Promise.all([obtenerDirectiva(), listarCandidatos(), listarHistorialPeriodos()]);
      setDirectiva(dirRes.datos);
      setCandidatos(canRes.datos || []);
      setHistorial(histRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const abrirAsignar = async () => {
    setError('');
    setNuevosCargos(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocales([{ id_usuario: '' }]);
    setModalAsignar(true);
    try {
      const res = await listarComuneros({ estado: 'activo' });
      setComuneros(res.datos || []);
    } catch { }
  };

  const handleAsignar = async () => {
    const todos = [
      ...nuevosCargos.filter((c) => c.id_usuario),
      ...vocales.filter((v) => v.id_usuario).map((v) => ({ cargo: 'vocal', id_usuario: v.id_usuario })),
    ];
    if (todos.length === 0) { setError('Seleccione al menos un miembro'); return; }
    try {
      setLoading(true);
      const res = await fetch('/api/directiva/asignar', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ cargos: todos }),
      }).then((r) => r.json());
      if (res.ok) {
        setSuccess(res.mensaje);
        setModalAsignar(false);
        cargarDatos();
      } else {
        setError(res.mensaje);
      }
    } catch (err) {
      setError('Error al asignar cargos');
    } finally {
      setLoading(false);
    }
  };

  const handleReemplazar = async () => {
    try {
      setLoading(true);
      const res = await reemplazarMiembro({ id_directiva: modalReemplazar.id_directiva, id_usuario: nuevoId, motivo: motivoReemplazo });
      setSuccess(res.mensaje);
      setModalReemplazar(null);
      setNuevoId('');
      setMotivoReemplazo('');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al reemplazar');
    } finally {
      setLoading(false);
    }
  };

  const abrirCambio = () => {
    setError('');
    setCargosCambio(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocalesCambio([{ id_usuario: '' }]);
    setModalCambio(true);
  };

  const handleCambio = async () => {
    const todos = [
      ...cargosCambio.filter((c) => c.id_usuario),
      ...vocalesCambio.filter((v) => v.id_usuario).map((v) => ({ cargo: 'vocal', id_usuario: v.id_usuario })),
    ];
    if (todos.length === 0) { setError('Seleccione al menos un miembro'); return; }
    try {
      setLoading(true);
      const res = await cambioCompleto(todos);
      setSuccess(res.mensaje);
      setModalCambio(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al realizar cambio');
    } finally {
      setLoading(false);
    }
  };

  const handleCerrarPeriodo = async () => {
    try {
      setLoading(true);
      const res = await cerrarPeriodo();
      setSuccess(res.mensaje);
      setModalCerrar(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cerrar periodo');
    } finally {
      setLoading(false);
    }
  };

  const renderMiembro = (label, data) => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-2">{label}</h3>
      {data ? (
        <div>
          <p className="font-medium text-gray-900">{data.usuario?.comunero?.nombres} {data.usuario?.comunero?.apellidos}</p>
          <p className="text-sm text-gray-500">@{data.usuario?.nombre_usuario}</p>
          <button onClick={() => { setModalReemplazar(data); setNuevoId(''); setMotivoReemplazo(''); }} className="mt-3 text-sm text-blue-600 hover:text-blue-800 transition-colors">Reemplazar</button>
        </div>
      ) : (
        <p className="text-gray-400 italic">Vacante</p>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestión de Directiva</h1>
          <p className="text-gray-600">Periodo {directiva?.periodo || '—'} · {directiva?.estado || '—'}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={abrirAsignar} className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Asignar Roles</button>
          <button onClick={abrirCambio} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Cambio Completo</button>
          {directiva?.estado === 'activo' && <button onClick={() => setModalCerrar(true)} className="bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Cerrar Periodo</button>}
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {CARGOS_DIRECTIVA.map((c) => renderMiembro(c.label, directiva?.[c.cargo]))}
      </div>

      {directiva?.vocales?.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Vocales ({directiva.vocales.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {directiva.vocales.map((v) => (
              <div key={v.id_directiva} className="flex justify-between items-center bg-gray-50 rounded-lg p-4">
                <div>
                  <p className="font-medium text-gray-900">{v.usuario?.comunero?.nombres} {v.usuario?.comunero?.apellidos}</p>
                  <p className="text-sm text-gray-500">@{v.usuario?.nombre_usuario}{v.usuario?.comunero?.sector ? ` · Sector: ${v.usuario.comunero.sector.nombre_sector}` : ''}</p>
                </div>
                <button onClick={() => { setModalReemplazar(v); setNuevoId(''); setMotivoReemplazo(''); }} className="text-sm text-blue-600 hover:text-blue-800">Reemplazar</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historial de periodos */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Historial de Periodos</h3>
        {historial.length === 0 ? <p className="text-gray-500">No hay periodos registrados</p> : (
          <div className="space-y-3">
            {historial.map((p) => {
              const expandido = historialExpandido === p.id_periodo_gestion;
              return (
                <div key={p.id_periodo_gestion} className="border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setHistorialExpandido(expandido ? null : p.id_periodo_gestion)}
                    className="w-full flex justify-between items-center px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div>
                      <p className="font-medium text-gray-800">Periodo {p.anio}</p>
                      <p className="text-xs text-gray-500">{new Date(p.fecha_inicio).toLocaleDateString()} - {new Date(p.fecha_fin).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {p.saldo_final !== null && <span className="text-sm font-medium text-gray-700">Saldo: ${p.saldo_final.toFixed(2)}</span>}
                      <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${p.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{p.estado}</span>
                      <svg className={`w-4 h-4 text-gray-400 transition-transform ${expandido ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {expandido && (
                    <div className="border-t px-4 py-3 bg-gray-50">
                      <p className="text-xs text-gray-500 mb-2">
                        Saldo inicial: ${p.saldo_inicial?.toFixed(2) || '0.00'}
                        {p.cerrado_por ? ` · Cerrado por: ${p.cerrado_por}` : ''}
                        {p.fecha_cierre ? ` · ${new Date(p.fecha_cierre).toLocaleDateString()}` : ''}
                      </p>
                      {p.miembros?.length > 0 && (
                        <table className="min-w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 uppercase">
                              <th className="text-left py-1 pr-4">Cargo</th>
                              <th className="text-left py-1 pr-4">Nombre</th>
                              <th className="text-left py-1">Hasta</th>
                            </tr>
                          </thead>
                          <tbody>
                            {p.miembros.map((m, i) => (
                              <tr key={i} className="border-t border-gray-200">
                                <td className="py-1 pr-4 capitalize font-medium text-gray-700">{m.cargo}</td>
                                <td className="py-1 pr-4 text-gray-600">{m.nombre} ({m.usuario})</td>
                                <td className="py-1 text-gray-500">{m.fecha_finalizacion ? new Date(m.fecha_finalizacion).toLocaleDateString() : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Reemplazar */}
      {modalReemplazar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Reemplazar {modalReemplazar.cargo}</h2>
              <button onClick={() => setModalReemplazar(null)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nuevo miembro *</label>
                <select value={nuevoId} onChange={(e) => setNuevoId(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleccione un usuario</option>
                  {candidatos.map((u) => <option key={u.id_usuario} value={u.id_usuario}>{u.comunero?.nombres} {u.comunero?.apellidos} (@{u.nombre_usuario})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motivo</label>
                <textarea value={motivoReemplazo} onChange={(e) => setMotivoReemplazo(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Renuncia voluntaria" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalReemplazar(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleReemplazar} disabled={loading || !nuevoId} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">{loading ? 'Procesando...' : 'Reemplazar'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Asignar Roles */}
      {modalAsignar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-lg">
              <h2 className="text-xl font-bold text-gray-800">Asignar Roles de Directiva</h2>
              <button onClick={() => setModalAsignar(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">Si no hay un periodo activo, se creará automáticamente.</p>
              <div className="space-y-4">
                {nuevosCargos.map((nc, idx) => (
                  <div key={nc.cargo}>
                    <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                    <select value={nc.id_usuario} onChange={(e) => { const u = [...nuevosCargos]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setNuevosCargos(u); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un comunero</option>
                      {comuneros.map((c) => <option key={c.id_comunero} value={c.id_comunero}>{c.nombres} {c.apellidos} - {c.cedula}</option>)}
                    </select>
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vocales</label>
                  {vocales.map((v, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <select value={v.id_usuario} onChange={(e) => { const u = [...vocales]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setVocales(u); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Seleccione un comunero</option>
                        {comuneros.filter((c) => !vocales.some((vv, vi) => vi !== idx && vv.id_usuario === String(c.id_comunero)) && !nuevosCargos.some((nc) => nc.id_usuario === String(c.id_comunero))).map((c) => <option key={c.id_comunero} value={c.id_comunero}>{c.nombres} {c.apellidos} - {c.cedula}</option>)}
                      </select>
                      {vocales.length > 1 && <button onClick={() => setVocales(vocales.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg">×</button>}
                    </div>
                  ))}
                  <button onClick={() => setVocales([...vocales, { id_usuario: '' }])} className="text-sm text-blue-600 hover:text-blue-800">+ Agregar vocal</button>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setModalAsignar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleAsignar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">{loading ? 'Guardando...' : 'Asignar Roles'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cambio Completo */}
      {modalCambio && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-lg">
              <h2 className="text-xl font-bold text-gray-800">Cambio Completo de Directiva</h2>
              <button onClick={() => setModalCambio(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-orange-600 mb-4">El periodo anterior se cerrará automáticamente y se creará uno nuevo.</p>
              <div className="space-y-4">
                {cargosCambio.map((nc, idx) => (
                  <div key={nc.cargo}>
                    <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                    <select value={nc.id_usuario} onChange={(e) => { const u = [...cargosCambio]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setCargosCambio(u); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un comunero</option>
                      {comuneros.map((c) => <option key={c.id_comunero} value={c.id_comunero}>{c.nombres} {c.apellidos} - {c.cedula}</option>)}
                    </select>
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vocales</label>
                  {vocalesCambio.map((v, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <select value={v.id_usuario} onChange={(e) => { const u = [...vocalesCambio]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setVocalesCambio(u); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Seleccione un comunero</option>
                        {comuneros.filter((c) => !vocalesCambio.some((vv, vi) => vi !== idx && vv.id_usuario === String(c.id_comunero)) && !cargosCambio.some((nc) => nc.id_usuario === String(c.id_comunero))).map((c) => <option key={c.id_comunero} value={c.id_comunero}>{c.nombres} {c.apellidos} - {c.cedula}</option>)}
                      </select>
                      {vocalesCambio.length > 1 && <button onClick={() => setVocalesCambio(vocalesCambio.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg">×</button>}
                    </div>
                  ))}
                  <button onClick={() => setVocalesCambio([...vocalesCambio, { id_usuario: '' }])} className="text-sm text-blue-600 hover:text-blue-800">+ Agregar vocal</button>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setModalCambio(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleCambio} disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">{loading ? 'Procesando...' : 'Realizar Cambio'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cerrar Periodo */}
      {modalCerrar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Cerrar Periodo</h2>
            <p className="text-gray-600 mb-2">¿Está seguro de cerrar el periodo actual?</p>
            <p className="text-sm text-orange-600 mb-4">Se creará un nuevo periodo y el saldo actual pasará como ingreso inicial.</p>
            <div className="flex gap-3">
              <button onClick={() => setModalCerrar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleCerrarPeriodo} disabled={loading} className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:bg-gray-400">{loading ? 'Cerrando...' : 'Cerrar Periodo'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
