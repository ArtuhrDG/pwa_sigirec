import { useState, useEffect, useMemo } from 'react';
import { obtenerDirectiva, listarHistorialPeriodos, listarCandidatosReemplazo, reemplazarMiembro, asignarRoles, cerrarPeriodoAdministrativo } from '../services/servicioDirectiva';
import { IconoCerrar, IconoEditar } from '../utils/iconos';
import { useOfflineLock } from '../hooks/useOfflineLock';

const CARGOS_DIRECTIVA = [
  { cargo: 'presidente', label: 'Presidente' },
  { cargo: 'vicepresidente', label: 'Vicepresidente' },
  { cargo: 'secretario', label: 'Secretario' },
  { cargo: 'tesorero', label: 'Tesorero' },
  { cargo: 'sindico', label: 'Síndico' },
];

const MAX_VOCALES = 4;
const MOTIVOS_SALIDA = [
  { value: 'fallecimiento', label: 'Fallecimiento' },
  { value: 'renuncia_voluntaria', label: 'Renuncia Voluntaria' },
  { value: 'decision_comunidad', label: 'Decisión de la Comunidad' },
];

export default function PaginaDirectiva() {
  const [directiva, setDirectiva] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [historialExpandido, setHistorialExpandido] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Reemplazar
  const [modalReemplazar, setModalReemplazar] = useState(false);
  const [miembroReemplazar, setMiembroReemplazar] = useState(null);
  const [candidatosReemplazo, setCandidatosReemplazo] = useState([]);
  const [nuevoIdReemplazo, setNuevoIdReemplazo] = useState('');
  const [motivoReemplazo, setMotivoReemplazo] = useState('');

  // Asignar (primera vez)
  const [modalAsignar, setModalAsignar] = useState(false);
  const [nuevosCargos, setNuevosCargos] = useState(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
  const [vocales, setVocales] = useState([{ id_usuario: '' }]);
  const [todosComuneros, setTodosComuneros] = useState([]);

  // Cerrar Periodo Administrativo
  const [modalCerrarPeriodo, setModalCerrarPeriodo] = useState(false);
  const bloqueadoOffline = useOfflineLock('directiva');
  const [cargosNuevoPeriodo, setCargosNuevoPeriodo] = useState(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
  const [vocalesNuevoPeriodo, setVocalesNuevoPeriodo] = useState([{ id_usuario: '' }]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [comunerosCierrePeriodo, setComunerosCierrePeriodo] = useState([]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [dirRes, histRes] = await Promise.all([obtenerDirectiva(), listarHistorialPeriodos()]);
      setDirectiva(dirRes.datos);
      setHistorial(histRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  // Auto-abrir asignar si no hay miembros
  useEffect(() => {
    if (!loading && directiva) {
      const hayMiembros = CARGOS_DIRECTIVA.some((c) => directiva[c.cargo]);
      const hayVocales = (directiva.vocales || []).length > 0;
      if (!hayMiembros && !hayVocales) abrirAsignar();
    }
  }, [directiva, loading]);

  useEffect(() => {
    if (vocales.length > 0 && vocales.length < MAX_VOCALES && vocales[vocales.length - 1].id_usuario) {
      setVocales((prev) => [...prev, { id_usuario: '' }]);
    }
  }, [vocales]);

  useEffect(() => {
    if (vocalesNuevoPeriodo.length > 0 && vocalesNuevoPeriodo.length < MAX_VOCALES && vocalesNuevoPeriodo[vocalesNuevoPeriodo.length - 1].id_usuario) {
      setVocalesNuevoPeriodo((prev) => [...prev, { id_usuario: '' }]);
    }
  }, [vocalesNuevoPeriodo]);

  // Cargar candidatos para reemplazo
  const cargarCandidatosReemplazo = async (sectorId) => {
    try {
      const res = await listarCandidatosReemplazo(sectorId);
      if (res.ok) setCandidatosReemplazo(res.datos || []);
    } catch (err) {
      setError('Error al cargar candidatos');
    }
  };

  const abrirReemplazar = (miembro) => {
    setMiembroReemplazar(miembro);
    setNuevoIdReemplazo('');
    setMotivoReemplazo('');
    setError('');
    // Si es vocal, filtrar por sector
    const sectorId = miembro?.cargo === 'vocal' ? miembro?.usuario?.comunero?.sector?.id_sector : null;
    cargarCandidatosReemplazo(sectorId);
    setModalReemplazar(true);
  };

  const handleReemplazar = async () => {
    if (!miembroReemplazar?.id_directiva) { setError('No hay un miembro activo en este cargo'); return; }
    if (!nuevoIdReemplazo) { setError('Seleccione el nuevo comunero'); return; }
    if (!motivoReemplazo) { setError('Seleccione el motivo de salida'); return; }
    try {
      setLoading(true);
      const res = await reemplazarMiembro({
        id_directiva: miembroReemplazar.id_directiva,
        id_usuario: nuevoIdReemplazo,
        motivo: motivoReemplazo,
      });
      setSuccess(res.mensaje);
      if (motivoReemplazo !== 'fallecimiento') {
        setSuccess(`${res.mensaje} — Se generó multa por incumplimiento.`);
      }
      setModalReemplazar(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al reemplazar');
    } finally {
      setLoading(false);
    }
  };

  const abrirAsignar = () => {
    setError('');
    setNuevosCargos(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocales([{ id_usuario: '' }]);
    setTodosComuneros([]);
    // Load comuneros
    listarCandidatosReemplazo().then((res) => { if (res.ok) setTodosComuneros(res.datos || []); });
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

  const abrirCerrarPeriodo = () => {
    if (!directiva?.cierre_habilitado) return;
    setError('');
    setCargosNuevoPeriodo(CARGOS_DIRECTIVA.map((c) => ({ cargo: c.cargo, id_usuario: '' })));
    setVocalesNuevoPeriodo([{ id_usuario: '' }]);
    const sigAnio = directiva?.periodo ? directiva.periodo + 1 : new Date().getFullYear();
    setFechaInicio(`${sigAnio}-01-01`);
    setFechaFin(`${sigAnio}-12-31`);
    // Cargar TODOS los comuneros incluyendo directivos actuales (pueden ser reelegidos)
    listarCandidatosReemplazo(null, true).then((res) => {
      if (res.ok) setComunerosCierrePeriodo(res.datos || []);
    });
    setModalCerrarPeriodo(true);
  };

  const handleCerrarPeriodo = async () => {
    const todos = [
      ...cargosNuevoPeriodo.filter((c) => c.id_usuario),
      ...vocalesNuevoPeriodo.filter((v) => v.id_usuario).map((v) => ({ cargo: 'vocal', id_usuario: v.id_usuario })),
    ];
    if (todos.length === 0) { setError('Seleccione al menos un miembro'); return; }
    try {
      setLoading(true);
      const res = await cerrarPeriodoAdministrativo(todos, fechaInicio, fechaFin);
      setSuccess(res.mensaje);
      setModalCerrarPeriodo(false);
      cargarDatos();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cerrar periodo');
    } finally {
      setLoading(false);
    }
  };

  // Build candidate list for reemplazo
  const idsDirectivosActuales = useMemo(() => {
    if (!directiva) return new Set();
    const ids = new Set();
    CARGOS_DIRECTIVA.forEach((c) => { if (directiva[c.cargo]?.usuario?.id_usuario) ids.add(directiva[c.cargo].usuario.id_usuario); });
    (directiva.vocales || []).forEach((v) => { if (v.usuario?.id_usuario) ids.add(v.usuario.id_usuario); });
    return ids;
  }, [directiva]);

  const opcionesCandidatos = candidatosReemplazo.map((c) => ({
    valor: c.id_usuario,
    label: `${c.nombres} ${c.apellidos} - ${c.cedula}${c.sector ? ` [${c.sector.nombre_sector}]` : ''}`,
  }));

  // Excluir seleccionados en asignar
  const idsSelAsignar = useMemo(() => {
    const ids = new Set(nuevosCargos.map((c) => parseInt(c.id_usuario)).filter(Boolean));
    vocales.forEach((v) => { if (v.id_usuario) ids.add(parseInt(v.id_usuario)); });
    return ids;
  }, [nuevosCargos, vocales]);

  const idsSelNuevoPeriodo = useMemo(() => {
    const ids = new Set(cargosNuevoPeriodo.map((c) => parseInt(c.id_usuario)).filter(Boolean));
    vocalesNuevoPeriodo.forEach((v) => { if (v.id_usuario) ids.add(parseInt(v.id_usuario)); });
    return ids;
  }, [cargosNuevoPeriodo, vocalesNuevoPeriodo]);

  const sectoresOcupados = useMemo(() => {
    return vocales.map((v) => {
      const c = todosComuneros.find((cu) => cu.id_usuario === parseInt(v.id_usuario));
      return c ? c.sector?.id_sector : null;
    }).filter(Boolean);
  }, [vocales, todosComuneros]);

  const sectoresOcupadosNuevoPeriodo = useMemo(() => {
    return vocalesNuevoPeriodo.map((v) => {
      const c = comunerosCierrePeriodo.find((cu) => cu.id_usuario === parseInt(v.id_usuario));
      return c ? c.sector?.id_sector : null;
    }).filter(Boolean);
  }, [vocalesNuevoPeriodo, comunerosCierrePeriodo]);

  const tieneMiembros = directiva && (
    CARGOS_DIRECTIVA.some((c) => directiva[c.cargo]) || (directiva.vocales || []).length > 0
  );

  const renderSelect = (opciones, value, onChange, placeholder) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm">
      <option value="">{placeholder || 'Seleccione...'}</option>
      {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
    </select>
  );

  return (
    <div className="container mx-auto px-3 py-4">

      {bloqueadoOffline && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>Modo offline — solo consulta disponible en este módulo</span>
        </div>
      )}

      <div className="mb-6 flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Gestión Directivas</h1>
          <p className="text-gray-600">Periodo {directiva?.periodo || '—'} · {directiva?.estado || '—'} · Saldo inicial: ${Number(directiva?.saldo_inicial || 0).toFixed(2)}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {tieneMiembros && (
            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={abrirCerrarPeriodo}
                disabled={bloqueadoOffline || !directiva?.cierre_habilitado}
                title={
                  bloqueadoOffline
                    ? 'No disponible sin conexión'
                    : !directiva?.cierre_habilitado
                    ? directiva?.cierre_motivo_inhabilitado || 'Cierre no disponible en esta fecha'
                    : 'Cerrar periodo administrativo y elegir nueva directiva'
                }
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cerrar Periodo Administrativo
              </button>
              {!directiva?.cierre_habilitado && directiva?.cierre_motivo_inhabilitado && (
                <span className="text-xs text-orange-600 mt-1 max-w-xs text-right">
                  {directiva.cierre_motivo_inhabilitado}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg">{success}</div>}

      {/* Directivos principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
        {CARGOS_DIRECTIVA.map((c) => {
          const miembro = directiva?.[c.cargo];
          return (
            <div key={c.cargo} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-800">{c.label}</h3>
                {tieneMiembros && miembro && (
                  <button type="button" onClick={() => abrirReemplazar(miembro)} disabled={bloqueadoOffline} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed" title={bloqueadoOffline ? 'No disponible sin conexión' : 'Reemplazar directivo'}>
                    <IconoEditar size={16} />
                  </button>
                )}
              </div>
              {miembro ? (
                <div>
                  <p className="font-medium text-gray-900">{miembro.usuario?.comunero?.nombres} {miembro.usuario?.comunero?.apellidos}</p>
                  <p className="text-sm text-gray-500">@{miembro.usuario?.nombre_usuario}</p>
                  {miembro.usuario?.comunero?.sector && (
                    <p className="text-xs text-gray-400 mt-1">Sector: {miembro.usuario.comunero.sector.nombre_sector}</p>
                  )}
                </div>
              ) : (
                <p className="text-gray-400 italic">Vacante</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Vocales */}
      {directiva?.vocales?.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Vocales ({directiva.vocales.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {directiva.vocales.map((v) => (
              <div key={v.id_directiva} className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
                <div>
                  <p className="font-medium text-gray-900">{v.usuario?.comunero?.nombres} {v.usuario?.comunero?.apellidos}</p>
                  <p className="text-sm text-gray-500">@{v.usuario?.nombre_usuario}{v.usuario?.comunero?.sector ? ` · Sector: ${v.usuario.comunero.sector.nombre_sector}` : ''}</p>
                </div>
                <button type="button" onClick={() => abrirReemplazar(v)} disabled={bloqueadoOffline} className="text-blue-600 hover:bg-blue-100 p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed" title={bloqueadoOffline ? 'No disponible sin conexión' : 'Reemplazar vocal'}>
                  <IconoEditar size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Reemplazar */}
      {modalReemplazar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Reemplazar {miembroReemplazar?.cargo === 'vocal' ? 'Vocal' : miembroReemplazar?.cargo}</h2>
              <button type="button" onClick={() => setModalReemplazar(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800"><span className="font-medium">Actual:</span> {miembroReemplazar?.usuario?.comunero?.nombres} {miembroReemplazar?.usuario?.comunero?.apellidos} (@{miembroReemplazar?.usuario?.nombre_usuario})</p>
                {miembroReemplazar?.usuario?.comunero?.sector && (
                  <p className="text-xs text-blue-600 mt-1">Sector: {miembroReemplazar.usuario.comunero.sector.nombre_sector}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Motivo de salida *</label>
                <select value={motivoReemplazo} onChange={(e) => setMotivoReemplazo(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                  <option value="">Seleccione el motivo</option>
                  {MOTIVOS_SALIDA.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                {(motivoReemplazo === 'renuncia_voluntaria' || motivoReemplazo === 'decision_comunidad') && (
                  <p className="text-xs text-amber-600 mt-1">Se generará una multa automática por incumplimiento de cargo directivo.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nuevo comunero *</label>
                {renderSelect(opcionesCandidatos, nuevoIdReemplazo, setNuevoIdReemplazo, 'Seleccione un comunero')}
                {miembroReemplazar?.cargo === 'vocal' && (
                  <p className="text-xs text-gray-500 mt-1">Solo se muestran comuneros del sector correspondiente.</p>
                )}
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button type="button" onClick={() => setModalReemplazar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
              <button type="button" onClick={handleReemplazar} disabled={loading || bloqueadoOffline || !nuevoIdReemplazo || !motivoReemplazo} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                {loading ? 'Procesando...' : 'Reemplazar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Asignar (primera vez) */}
      {modalAsignar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Configurar Directiva</h2>
              <button type="button" onClick={() => setModalAsignar(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">No hay directiva configurada. Seleccione los comuneros que ocuparán los cargos directivos. Se creará un periodo de gestión automáticamente.</p>
              <div className="space-y-4">
                {nuevosCargos.map((nc, idx) => (
                  <div key={nc.cargo}>
                    <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{nc.cargo} *</label>
                    <select value={nc.id_usuario} onChange={(e) => { const u = [...nuevosCargos]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setNuevosCargos(u); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un comunero</option>
                      {todosComuneros.filter((c) => !idsSelAsignar.has(c.id_usuario) || String(c.id_usuario) === String(nc.id_usuario)).map((c) => (
                        <option key={c.id_usuario} value={c.id_usuario}>{c.nombres} {c.apellidos} - {c.cedula}{c.sector ? ` [${c.sector.nombre_sector}]` : ''}</option>
                      ))}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vocales</label>
                  {vocales.map((v, idx) => (
                    <div key={idx} className="flex gap-2 mb-2">
                      <select value={v.id_usuario} onChange={(e) => { const u = [...vocales]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setVocales(u); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Seleccione un vocal</option>
                        {todosComuneros.filter((c) => {
                          if (String(c.id_usuario) === String(v.id_usuario)) return true;
                          if (idsSelAsignar.has(c.id_usuario)) return false;
                          if (!c.sector) return true;
                          if (sectoresOcupados.includes(c.sector.id_sector)) return false;
                          return true;
                        }).map((c) => (
                          <option key={c.id_usuario} value={c.id_usuario}>{c.nombres} {c.apellidos} - {c.cedula}{c.sector ? ` [${c.sector.nombre_sector}]` : ''}</option>
                        ))}
                      </select>
                      {vocales.length > 1 && idx === vocales.length - 1 && v.id_usuario === '' && (
                        <button type="button" onClick={() => setVocales(vocales.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg self-start mt-1">×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModalAsignar(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="button" onClick={handleAsignar} disabled={loading || bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Guardando...' : 'Guardar Directiva'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cerrar Periodo Administrativo */}
      {modalCerrarPeriodo && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-xl w-full my-8">
            <div className="sticky top-0 bg-white border-b px-3 py-2 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Cerrar Periodo Administrativo</h2>
              <button type="button" onClick={() => setModalCerrarPeriodo(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <div className="p-6">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-orange-700">
                  <span className="font-medium">Importante:</span> Esta acción cerrará el periodo actual y creará uno nuevo. Todos los aportes y multas deben estar consolidados. Los directivos actuales <span className="font-medium">pueden ser reelegidos</span> en el mismo o en diferente cargo.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha inicio nuevo periodo *</label>
                  <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha fin nuevo periodo *</label>
                  <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              {cargosNuevoPeriodo.map((nc, idx) => (
                <div key={nc.cargo} className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">Nuevo {nc.cargo} *</label>
                  <select value={nc.id_usuario} onChange={(e) => { const u = [...cargosNuevoPeriodo]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setCargosNuevoPeriodo(u); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un comunero</option>
                    {comunerosCierrePeriodo.filter((c) => {
                      if (String(c.id_usuario) === String(nc.id_usuario)) return true;
                      if (idsSelNuevoPeriodo.has(c.id_usuario)) return false;
                      return true;
                    }).map((c) => (
                      <option key={c.id_usuario} value={c.id_usuario}>{c.nombres} {c.apellidos} - {c.cedula}{c.sector ?  [] : ''}</option>
                    ))}
                  </select>
                </div>
              ))}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Nuevos Vocales</label>
                {vocalesNuevoPeriodo.map((v, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <select value={v.id_usuario} onChange={(e) => { const u = [...vocalesNuevoPeriodo]; u[idx] = { ...u[idx], id_usuario: e.target.value }; setVocalesNuevoPeriodo(u); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="">Seleccione un vocal</option>
                      {comunerosCierrePeriodo.filter((c) => {
                        if (String(c.id_usuario) === String(v.id_usuario)) return true;
                        if (idsSelNuevoPeriodo.has(c.id_usuario)) return false;
                        if (!c.sector) return true;
                        if (sectoresOcupadosNuevoPeriodo.includes(c.sector.id_sector)) return false;
                        return true;
                      }).map((c) => (
                        <option key={c.id_usuario} value={c.id_usuario}>{c.nombres} {c.apellidos} - {c.cedula}{c.sector ?  [] : ''}</option>
                      ))}
                    </select>
                    {vocalesNuevoPeriodo.length > 1 && idx === vocalesNuevoPeriodo.length - 1 && v.id_usuario === '' && (
                      <button type="button" onClick={() => setVocalesNuevoPeriodo(vocalesNuevoPeriodo.filter((_, i) => i !== idx))} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg self-start mt-1">×</button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModalCerrarPeriodo(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="button" onClick={handleCerrarPeriodo} disabled={loading || bloqueadoOffline} title={bloqueadoOffline ? 'No disponible sin conexión' : ''} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">
                  {loading ? 'Procesando...' : 'Cerrar Periodo'}
                </button>
              </div>
            </div>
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
                  <button type="button" onClick={() => setHistorialExpandido(exp ? null : p.id_periodo_gestion)}
                    className="w-full flex justify-between items-center px-3 py-2 hover:bg-gray-50 text-left">
                    <div>
                      <p className="font-medium text-gray-800">Periodo {p.anio}</p>
                      <p className="text-xs text-gray-500">{new Date(p.fecha_inicio).toLocaleDateString()} - {new Date(p.fecha_fin).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {p.saldo_final !== null && <span className="text-sm font-medium text-gray-700">Saldo: ${Number(p.saldo_final).toFixed(2)}</span>}
                      <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${p.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{p.estado}</span>
                      <svg className={`w-4 h-4 text-gray-400 transition-transform ${exp ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>
                  {exp && (
                    <div className="border-t px-3 py-2 bg-gray-50">
                      <p className="text-xs text-gray-500 mb-2">
                        Saldo inicial: ${Number(p.saldo_inicial || 0).toFixed(2)}
                        {p.cerrado_por ? ` · Cerrado por: ${p.cerrado_por}` : ''}
                      </p>
                      {p.miembros?.length > 0 && (
                        <table className="min-w-full text-xs">
                          <thead><tr className="text-gray-500 uppercase"><th className="text-left py-1 pr-4">Cargo</th><th className="text-left py-1 pr-4">Nombre</th><th className="text-left py-1 pr-4">Motivo salida</th><th className="text-left py-1">Hasta</th></tr></thead>
                          <tbody>{p.miembros.map((m, i) => (
                            <tr key={i} className="border-t border-gray-200">
                              <td className="py-1 pr-4 capitalize font-medium text-gray-700">{m.cargo}</td>
                              <td className="py-1 pr-4 text-gray-600">{m.nombre} ({m.usuario})</td>
                              <td className="py-1 pr-4 text-gray-500">{m.motivo_finalizacion || '—'}</td>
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
    </div>
  );
}
