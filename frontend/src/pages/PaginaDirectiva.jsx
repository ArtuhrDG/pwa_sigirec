import { useState, useEffect, useMemo } from 'react';
import { obtenerDirectiva, listarHistorialPeriodos, reemplazarMiembro, cambioCompleto, asignarRoles } from '../services/servicioDirectiva';
import { listarComuneros } from '../services/servicioComuneros';
import SelectConBusqueda from '../components/SelectConBusqueda';
import { IconoCerrar } from '../utils/iconos';

const CARGOS_DIRECTIVA = [
  { cargo: 'presidente', label: 'Presidente' },
  { cargo: 'tesorero', label: 'Tesorero' },
  { cargo: 'secretario', label: 'Secretario' },
];

const MAX_VOCALES = 4;

export default function PaginaDirectiva() {
  const [directiva, setDirectiva] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [historialExpandido, setHistorialExpandido] = useState(null);
  const [comuneros, setComuneros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalReemplazar, setModalReemplazar] = useState(false);
  const [cargoSeleccionado, setCargoSeleccionado] = useState('');
  const [miembroActual, setMiembroActual] = useState(null);
  const [nuevoIdReemplazo, setNuevoIdReemplazo] = useState('');
  const [motivoReemplazo, setMotivoReemplazo] = useState('');

  const [modalAsignar, setModalAsignar] = useState(false);
  const [nuevosCargos, setNuevosCargos] = useState(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
  const [vocales, setVocales] = useState([{ id_usuario: '' }]);

  const [modalCambio, setModalCambio] = useState(false);
  const [cargosCambio, setCargosCambio] = useState(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
  const [vocalesCambio, setVocalesCambio] = useState([{ id_usuario: '' }]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  const comunerosConUsuario = comuneros.filter((c) => c.usuario);

  // IDs de todos los miembros actuales (para excluir de selección)
  const idsDirectivosActuales = useMemo(() => {
    if (!directiva) return new Set();
    const ids = new Set();
    CARGOS_DIRECTIVA.forEach((c) => { if (directiva[c.cargo]?.usuario?.id_usuario) ids.add(directiva[c.cargo].usuario.id_usuario); });
    (directiva.vocales || []).forEach((v) => { if (v.usuario?.id_usuario) ids.add(v.usuario.id_usuario); });
    return ids;
  }, [directiva]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [dirRes, histRes, comRes] = await Promise.all([
        obtenerDirectiva(), listarHistorialPeriodos(),
        listarComuneros({ estado: 'activo' }),
      ]);
      setDirectiva(dirRes.datos);
      setHistorial(histRes.datos || []);
      setComuneros(comRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  useEffect(() => {
    if (!loading && directiva) {
      const hayMiembros = CARGOS_DIRECTIVA.some((c) => directiva[c.cargo]);
      const hayVocales = (directiva.vocales || []).length > 0;
      if (!hayMiembros && !hayVocales) abrirAsignar();
    }
  }, [directiva, loading]);

  // Issue 3: Auto-agregar selector de vocal cuando el último tiene valor
  useEffect(() => {
    if (vocales.length > 0 && vocales.length < MAX_VOCALES) {
      if (vocales[vocales.length - 1].id_usuario) {
        setVocales((prev) => [...prev, { id_usuario: '' }]);
      }
    }
  }, [vocales]);

  useEffect(() => {
    if (vocalesCambio.length > 0 && vocalesCambio.length < MAX_VOCALES) {
      if (vocalesCambio[vocalesCambio.length - 1].id_usuario) {
        setVocalesCambio((prev) => [...prev, { id_usuario: '' }]);
      }
    }
  }, [vocalesCambio]);

  // Issue 6: IDs ya seleccionados en Asignar (para excluir de otros selects)
  const idsSeleccionadosAsignar = useMemo(() => {
    const ids = new Set(nuevosCargos.map((c) => parseInt(c.id_usuario)).filter(Boolean));
    vocales.forEach((v) => { if (v.id_usuario) ids.add(parseInt(v.id_usuario)); });
    return ids;
  }, [nuevosCargos, vocales]);

  const idsSeleccionadosCambio = useMemo(() => {
    const ids = new Set(cargosCambio.map((c) => parseInt(c.id_usuario)).filter(Boolean));
    vocalesCambio.forEach((v) => { if (v.id_usuario) ids.add(parseInt(v.id_usuario)); });
    return ids;
  }, [cargosCambio, vocalesCambio]);

  // Issue 3: control sectores ocupados
  const sectoresOcupados = useMemo(() => {
    return vocales.map((v) => {
      const c = comunerosConUsuario.find((cu) => cu.usuario?.id_usuario === parseInt(v.id_usuario));
      return c ? c.id_sector : null;
    }).filter(Boolean);
  }, [vocales, comunerosConUsuario]);

  const sectoresOcupadosCambio = useMemo(() => {
    return vocalesCambio.map((v) => {
      const c = comunerosConUsuario.find((cu) => cu.usuario?.id_usuario === parseInt(v.id_usuario));
      return c ? c.id_sector : null;
    }).filter(Boolean);
  }, [vocalesCambio, comunerosConUsuario]);

  const opcionesComuneros = comunerosConUsuario.map((c) => ({
    valor: c.usuario.id_usuario,
    label: `${c.nombres} ${c.apellidos} - ${c.cedula}${c.sector ? ` [${c.sector.nombre_sector}]` : ''}`,
    busqueda: `${c.nombres} ${c.apellidos} ${c.cedula}`,
    id_sector: c.id_sector,
  }));

  // Issue 2: Verificar si hay miembros asignados
  const tieneMiembros = directiva && (
    CARGOS_DIRECTIVA.some((c) => directiva[c.cargo]) || (directiva.vocales || []).length > 0
  );

  const abrirReemplazar = () => {
    setCargoSeleccionado('');
    setMiembroActual(null);
    setNuevoIdReemplazo('');
    setMotivoReemplazo('');
    setError('');
    setModalReemplazar(true);
  };

  const handleCargoSelect = (cargo) => {
    setCargoSeleccionado(cargo);
    const miembro = cargo.startsWith('vocal')
      ? directiva?.vocales?.[parseInt(cargo.split('_')[1])]
      : directiva?.[cargo];
    setMiembroActual(miembro || null);
    setNuevoIdReemplazo('');
  };

  const handleReemplazar = async () => {
    if (!miembroActual?.id_directiva) { setError('No hay un miembro activo en este cargo'); return; }
    if (!nuevoIdReemplazo) { setError('Seleccione el nuevo comunero'); return; }
    try {
      setLoading(true);
      const res = await reemplazarMiembro({
        id_directiva: miembroActual.id_directiva,
        id_usuario: nuevoIdReemplazo,
        motivo: motivoReemplazo || undefined,
      });
      setSuccess(res.mensaje);
      setModalReemplazar(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al reemplazar');
    } finally {
      setLoading(false);
    }
  };

  // Issue 4: Excluir directivos actuales del selector de nuevo comunero en reemplazo
  const opcionesReemplazo = opcionesComuneros.filter(
    (o) => !idsDirectivosActuales.has(o.valor) || o.valor === miembroActual?.usuario?.id_usuario
  );

  const abrirAsignar = () => {
    setError('');
    setNuevosCargos(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocales([{ id_usuario: '' }]);
    setModalAsignar(true);
  };

  const handleAsignar = async () => {
    const todos = [
      ...nuevosCargos.filter((c) => c.id_usuario),
      ...vocales.filter((v) => v.id_usuario).map((v) => ({ cargo: 'vocal', id_usuario: v.id_usuario })),
    ];
    if (todos.length === 0) { setError('Seleccione al menos un miembro'); return; }
    try {
      setLoading(true);
      const res = await asignarRoles(todos);
      if (res.ok) {
        setSuccess(res.mensaje);
        setModalAsignar(false);
        cargarDatos();
        setTimeout(() => setSuccess(''), 5000);
      } else {
        setError(res.mensaje);
      }
    } catch (err) { setError(err.response?.data?.mensaje || 'Error al asignar cargos'); }
    finally { setLoading(false); }
  };

  const abrirCambio = () => {
    setError('');
    setCargosCambio(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocalesCambio([{ id_usuario: '' }]);
    const year = new Date().getFullYear();
    setFechaInicio(`${year}-01-01`);
    setFechaFin(`${year}-12-31`);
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
      const res = await cambioCompleto(todos, fechaInicio, fechaFin);
      setSuccess(res.mensaje);
      setModalCambio(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al realizar cambio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestión de Directiva</h1>
          <p className="text-gray-600">Periodo {directiva?.periodo || '—'} · {directiva?.estado || '—'}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={abrirReemplazar} className="bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Reemplazar Directivo</button>
          {!tieneMiembros && (
            <button onClick={abrirAsignar} className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Asignar Roles</button>
          )}
          <button onClick={abrirCambio} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm">Cambio Completo</button>
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {CARGOS_DIRECTIVA.map((c) => (
          <div key={c.cargo} className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">{c.label}</h3>
            {directiva?.[c.cargo] ? (
              <div>
                <p className="font-medium text-gray-900">{directiva[c.cargo].usuario?.comunero?.nombres} {directiva[c.cargo].usuario?.comunero?.apellidos}</p>
                <p className="text-sm text-gray-500">@{directiva[c.cargo].usuario?.nombre_usuario}</p>
              </div>
            ) : (
              <p className="text-gray-400 italic">Vacante</p>
            )}
          </div>
        ))}
      </div>

      {directiva?.vocales?.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Vocales ({directiva.vocales.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {directiva.vocales.map((v) => (
              <div key={v.id_directiva} className="flex items-center bg-gray-50 rounded-lg p-4">
                <div>
                  <p className="font-medium text-gray-900">{v.usuario?.comunero?.nombres} {v.usuario?.comunero?.apellidos}</p>
                  <p className="text-sm text-gray-500">@{v.usuario?.nombre_usuario}{v.usuario?.comunero?.sector ? ` · Sector: ${v.usuario.comunero.sector.nombre_sector}` : ''}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historial */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Historial de Periodos</h3>
        {historial.length === 0 ? <p className="text-gray-500">No hay periodos registrados</p> : (
          <div className="space-y-3">
            {historial.map((p) => {
              const exp = historialExpandido === p.id_periodo_gestion;
              return (
                <div key={p.id_periodo_gestion} className="border border-gray-200 rounded-lg overflow-hidden">
                  <button onClick={() => setHistorialExpandido(exp ? null : p.id_periodo_gestion)}
                    className="w-full flex justify-between items-center px-4 py-3 hover:bg-gray-50 text-left">
                    <div>
                      <p className="font-medium text-gray-800">Periodo {p.anio}</p>
                      <p className="text-xs text-gray-500">{new Date(p.fecha_inicio).toLocaleDateString()} - {new Date(p.fecha_fin).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {p.saldo_final !== null && <span className="text-sm font-medium text-gray-700">Saldo: ${p.saldo_final.toFixed(2)}</span>}
                      <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${p.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{p.estado}</span>
                      <svg className={`w-4 h-4 text-gray-400 transition-transform ${exp ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>
                  {exp && (
                    <div className="border-t px-4 py-3 bg-gray-50">
                      <p className="text-xs text-gray-500 mb-2">
                        Saldo inicial: ${p.saldo_inicial?.toFixed(2) || '0.00'}
                        {p.cerrado_por ? ` · Cerrado por: ${p.cerrado_por}` : ''}
                        {p.fecha_cierre ? ` · ${new Date(p.fecha_cierre).toLocaleDateString()}` : ''}
                      </p>
                      {p.miembros?.length > 0 && (
                        <table className="min-w-full text-xs">
                          <thead><tr className="text-gray-500 uppercase"><th className="text-left py-1 pr-4">Cargo</th><th className="text-left py-1 pr-4">Nombre</th><th className="text-left py-1">Hasta</th></tr></thead>
                          <tbody>{p.miembros.map((m, i) => (
                            <tr key={i} className="border-t border-gray-200">
                              <td className="py-1 pr-4 capitalize font-medium text-gray-700">{m.cargo}</td>
                              <td className="py-1 pr-4 text-gray-600">{m.nombre} ({m.usuario})</td>
                              <td className="py-1 text-gray-500">{m.fecha_finalizacion ? new Date(m.fecha_finalizacion).toLocaleDateString() : '—'}</td>
                            </tr>
                          ))}</tbody>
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
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Reemplazar Directivo</h2>
              <button onClick={() => setModalReemplazar(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cargo a reemplazar *</label>
                <select value={cargoSeleccionado} onChange={(e) => handleCargoSelect(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleccione un cargo</option>
                  {CARGOS_DIRECTIVA.map((c) => (
                    <option key={c.cargo} value={c.cargo}>{c.label}{directiva?.[c.cargo] ? ` (${directiva[c.cargo].usuario?.comunero?.nombres} ${directiva[c.cargo].usuario?.comunero?.apellidos})` : ' — Vacante'}</option>
                  ))}
                  {directiva?.vocales?.map((v, i) => (
                    <option key={`vocal_${i}`} value={`vocal_${i}`}>Vocal {i + 1} ({v.usuario?.comunero?.nombres} {v.usuario?.comunero?.apellidos})</option>
                  ))}
                </select>
              </div>

              {miembroActual && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800"><span className="font-medium">Actual:</span> {miembroActual.usuario?.comunero?.nombres} {miembroActual.usuario?.comunero?.apellidos} (@{miembroActual.usuario?.nombre_usuario})</p>
                  {miembroActual.cargo === 'vocal' && miembroActual.usuario?.comunero?.sector && (
                    <p className="text-xs text-blue-600">Sector: {miembroActual.usuario.comunero.sector.nombre_sector}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nuevo comunero *</label>
                <SelectConBusqueda
                  value={nuevoIdReemplazo}
                  onChange={setNuevoIdReemplazo}
                  opciones={opcionesReemplazo}
                  placeholder="Seleccione un comunero"
                />
                {comuneros.filter((c) => !c.usuario).length > 0 && (
                  <p className="text-xs text-amber-600 mt-1">{comuneros.filter((c) => !c.usuario).length} comunero(s) sin usuario no aparecen.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motivo del cambio</label>
                <textarea value={motivoReemplazo} onChange={(e) => setMotivoReemplazo(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Ej: Renuncia voluntaria" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalReemplazar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button onClick={handleReemplazar} disabled={loading || !nuevoIdReemplazo || !cargoSeleccionado} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Reemplazar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Asignar Roles */}
      {modalAsignar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Asignar Roles de Directiva</h2>
              <button onClick={() => setModalAsignar(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">Si no hay un periodo activo se creará automáticamente. Máximo {MAX_VOCALES} vocales (uno por sector).</p>

              <div className="space-y-4">
                {nuevosCargos.map((nc, idx) => (
                  <div key={nc.cargo}>
                    <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                    <SelectConBusqueda
                      value={nc.id_usuario}
                      onChange={(v) => { const u = [...nuevosCargos]; u[idx] = { ...u[idx], id_usuario: v }; setNuevosCargos(u); }}
                      opciones={opcionesComuneros.filter((o) => !idsSeleccionadosAsignar.has(o.valor) || String(o.valor) === String(nc.id_usuario))}
                      placeholder="Seleccione un comunero"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vocales (máx. {MAX_VOCALES}, uno por sector)</label>
                  {vocales.map((v, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <div className="flex-1">
                        <SelectConBusqueda
                          value={v.id_usuario}
                          onChange={(val) => { const u = [...vocales]; u[idx] = { ...u[idx], id_usuario: val }; setVocales(u); }}
                          opciones={opcionesComuneros.filter((o) => {
                            if (String(o.valor) === String(v.id_usuario)) return true;
                            if (idsSeleccionadosAsignar.has(o.valor)) return false;
                            if (!sectoresOcupados.includes(o.id_sector)) return true;
                            return vocales.some((vv, vi) => vi !== idx && String(vv.id_usuario) === String(o.valor));
                          })}
                          placeholder="Seleccione un vocal"
                        />
                      </div>
                      {vocales.length > 1 && idx === vocales.length - 1 && v.id_usuario === '' && (
                        <button onClick={() => setVocales(vocales.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg self-start mt-1">×</button>
                      )}
                    </div>
                  ))}
                </div>
                {comuneros.filter((c) => !c.usuario).length > 0 && (
                  <p className="text-xs text-amber-600">{comuneros.filter((c) => !c.usuario).length} comunero(s) sin usuario no aparecen.</p>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setModalAsignar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleAsignar} disabled={loading} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Guardando...' : 'Asignar Roles'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cambio Completo */}
      {modalCambio && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Cambio Completo de Directiva</h2>
              <button onClick={() => setModalCambio(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-orange-600 mb-4">El periodo anterior se cerrará automáticamente y se creará uno nuevo.</p>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha inicio *</label>
                  <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha fin *</label>
                  <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              {cargosCambio.map((nc, idx) => (
                <div key={nc.cargo} className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                  <SelectConBusqueda
                    value={nc.id_usuario}
                    onChange={(v) => { const u = [...cargosCambio]; u[idx] = { ...u[idx], id_usuario: v }; setCargosCambio(u); }}
                    opciones={opcionesComuneros.filter((o) => !idsSeleccionadosCambio.has(o.valor) || String(o.valor) === String(nc.id_usuario))}
                    placeholder="Seleccione un comunero"
                  />
                </div>
              ))}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Vocales (máx. {MAX_VOCALES})</label>
                {vocalesCambio.map((v, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <div className="flex-1">
                      <SelectConBusqueda
                        value={v.id_usuario}
                        onChange={(val) => { const u = [...vocalesCambio]; u[idx] = { ...u[idx], id_usuario: val }; setVocalesCambio(u); }}
                        opciones={opcionesComuneros.filter((o) => {
                          if (String(o.valor) === String(v.id_usuario)) return true;
                          if (idsSeleccionadosCambio.has(o.valor)) return false;
                          if (!sectoresOcupadosCambio.includes(o.id_sector)) return true;
                          return vocalesCambio.some((vv, vi) => vi !== idx && String(vv.id_usuario) === String(o.valor));
                        })}
                        placeholder="Seleccione un vocal"
                      />
                    </div>
                    {vocalesCambio.length > 1 && idx === vocalesCambio.length - 1 && v.id_usuario === '' && (
                      <button onClick={() => setVocalesCambio(vocalesCambio.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg self-start mt-1">×</button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setModalCambio(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button onClick={handleCambio} disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Procesando...' : 'Realizar Cambio'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
