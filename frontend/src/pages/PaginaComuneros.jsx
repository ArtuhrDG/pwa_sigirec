import { useState, useEffect, useCallback, useRef } from 'react';
import { useOfflineLock } from '../hooks/useOfflineLock';
import {
  listarComuneros,
  listarSectores,
  crearComunero,
  actualizarComunero,
  cambiarEstadoComunero,
  eliminarComunero,
} from '../services/servicioComuneros';
import {
  IconoBusqueda,
  IconoAgregar,
  IconoEditar,
  IconoEliminar,
  IconoCerrar,
  IconoCheck,
  IconoFiltroLimpiar,
} from '../utils/iconos';

// ── Validación de cédula ecuatoriana ─────────────────────────────────────────
function validarCedula(cedula) {
  if (!/^\d{10}$/.test(cedula)) return false;
  const digitos = cedula.split('').map(Number);
  if (digitos[2] >= 6) return false;
  const provincia = parseInt(cedula.substring(0, 2));
  if (provincia < 1 || provincia > 24) return false;
  const digitoVerificador = digitos[9];
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let d = digitos[i];
    if (i % 2 === 0) { d *= 2; if (d >= 10) d -= 9; }
    suma += d;
  }
  const ultimoDigito = suma % 10;
  const verificador = ultimoDigito === 0 ? 0 : 10 - ultimoDigito;
  return verificador === digitoVerificador;
}

// ── Configuración de estados ──────────────────────────────────────────────────
const ESTADOS_CONFIG = {
  activo:    { label: 'Activo',    color: 'bg-green-50 text-green-700',     dot: 'bg-green-500' },
  jubilado:  { label: 'Jubilado',  color: 'bg-indigo-50 text-indigo-700',   dot: 'bg-indigo-500' },
  ausente:   { label: 'Ausente',   color: 'bg-amber-50 text-amber-700',     dot: 'bg-amber-500' },
  inactivo:  { label: 'Inactivo',  color: 'bg-gray-100 text-gray-600',      dot: 'bg-gray-400'  },
  fallecido: { label: 'Fallecido', color: 'bg-gray-200 text-gray-700',      dot: 'bg-gray-500'  },
};

// Transiciones de estado permitidas (fallecido es estado final)
const TRANSICIONES = {
  activo:   ['jubilado', 'ausente', 'inactivo', 'fallecido'],
  jubilado: ['activo', 'ausente', 'inactivo', 'fallecido'],
  ausente:  ['activo', 'jubilado', 'inactivo', 'fallecido'],
  inactivo: ['activo', 'jubilado', 'ausente', 'fallecido'],
  fallecido: [], // irreversible
};

// ── Formulario vacío ──────────────────────────────────────────────────────────
const formVacio = {
  cedula: '',
  nombres: '',
  apellidos: '',
  genero: 'masculino',
  telefono: '',
  correo_electronico: '',
  id_sector: '',
  cantidad_medidores: '1',
  fecha_ingreso: new Date().toISOString().split('T')[0],
};

// ── Badge de estado ───────────────────────────────────────────────────────────
function BadgeEstado({ estado }) {
  const cfg = ESTADOS_CONFIG[estado] || { label: estado, color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Dropdown de cambio de estado ──────────────────────────────────────────────
function DropdownEstado({ comunero, onCambiar, disabled }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const transiciones = TRANSICIONES[comunero.estado] || [];

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (transiciones.length === 0) {
    return (
      <span className="p-2 text-gray-300 cursor-not-allowed" title="Estado permanente">
        <IconoCerrar size={18} />
      </span>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setAbierto(!abierto)}
        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-40"
        title="Cambiar estado"
      >
        {/* Ícono de estado */}
        <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      </button>

      {abierto && (
        <div className="absolute right-0 top-10 z-30 bg-white rounded-xl shadow-xl border border-gray-100 min-w-[170px] py-1 animate-fade-in">
          <p className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Cambiar a</p>
          {transiciones.map((estado) => {
            const cfg = ESTADOS_CONFIG[estado];
            return (
              <button
                key={estado}
                type="button"
                onClick={() => { setAbierto(false); onCambiar(comunero, estado); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Formulario de comunero (crear / editar) ───────────────────────────────────
function FormularioComunero({ titulo, form, setForm, erroresForm, sectores, loading, error, onSubmit, onCancelar, editando, bloqueadoOffline }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-3 py-2 flex justify-between items-center rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-800">{titulo}</h2>
          <button type="button" onClick={onCancelar} className="text-gray-400 hover:text-gray-600 transition-colors">
            <IconoCerrar size={24} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{error}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Cédula *</label>
              <input
                type="text" required maxLength={10}
                value={form.cedula}
                onChange={(e) => setForm({ ...form, cedula: e.target.value.replace(/\D/g, '') })}
                disabled={!!editando}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${editando ? 'bg-gray-100 cursor-not-allowed' : ''} ${erroresForm.cedula ? 'border-red-400' : 'border-gray-300'}`}
                placeholder="0123456789"
              />
              {erroresForm.cedula && <p className="text-red-500 text-xs mt-1">{erroresForm.cedula}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Género *</label>
              <select required value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombres *</label>
              <input type="text" required value={form.nombres}
                onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${erroresForm.nombres ? 'border-red-400' : 'border-gray-300'}`} />
              {erroresForm.nombres && <p className="text-red-500 text-xs mt-1">{erroresForm.nombres}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Apellidos *</label>
              <input type="text" required value={form.apellidos}
                onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${erroresForm.apellidos ? 'border-red-400' : 'border-gray-300'}`} />
              {erroresForm.apellidos && <p className="text-red-500 text-xs mt-1">{erroresForm.apellidos}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Teléfono</label>
              <input type="tel" maxLength={10} value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${erroresForm.telefono ? 'border-red-400' : 'border-gray-300'}`}
                placeholder="09XXXXXXXX" />
              {erroresForm.telefono && <p className="text-red-500 text-xs mt-1">{erroresForm.telefono}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Correo Electrónico</label>
              <input type="email" value={form.correo_electronico}
                onChange={(e) => setForm({ ...form, correo_electronico: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${erroresForm.correo_electronico ? 'border-red-400' : 'border-gray-300'}`}
                placeholder="ejemplo@correo.com" />
              {erroresForm.correo_electronico && <p className="text-red-500 text-xs mt-1">{erroresForm.correo_electronico}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Sector *</label>
              <select required value={form.id_sector}
                onChange={(e) => setForm({ ...form, id_sector: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white ${erroresForm.id_sector ? 'border-red-400' : 'border-gray-300'}`}>
                <option value="">Seleccione un sector</option>
                {sectores.map((s) => (
                  <option key={s.id_sector} value={s.id_sector}>{s.nombre_sector}</option>
                ))}
              </select>
              {erroresForm.id_sector && <p className="text-red-500 text-xs mt-1">{erroresForm.id_sector}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Cantidad de Medidores</label>
              <input type="number" min="1" value={form.cantidad_medidores}
                onChange={(e) => setForm({ ...form, cantidad_medidores: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Fecha de Ingreso * {editando && <span className="text-xs text-gray-400">(No editable)</span>}
              </label>
              <input type="date" required value={form.fecha_ingreso}
                onChange={(e) => setForm({ ...form, fecha_ingreso: e.target.value })}
                disabled={!!editando}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm ${editando ? 'bg-gray-100 cursor-not-allowed' : 'border-gray-300'}`} />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button type="button" onClick={onCancelar}
              className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium">
              Cancelar
            </button>
            <button type="submit" disabled={loading || bloqueadoOffline}
              className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-gray-400 text-sm font-medium">
              {loading ? 'Guardando...' : editando ? 'Actualizar' : 'Crear Comunero'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────
export default function PaginaComuneros() {
  const [comuneros, setComuneros] = useState([]);
  const [sectores, setSectores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [advertencia, setAdvertencia] = useState('');

  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [sectorFiltro, setSectorFiltro] = useState('');

  // Modales
  const [modalForm, setModalForm] = useState(null); // 'crear' | 'editar'
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });
  const [erroresForm, setErroresForm] = useState({});
  const [errorForm, setErrorForm] = useState('');

  // Modal eliminar — guarda el objeto comunero completo para mostrar el nombre
  const [modalEliminar, setModalEliminar] = useState(null);
  const bloqueadoOffline = useOfflineLock('comuneros');

  // Modal fallecido
  const [modalFallecido, setModalFallecido] = useState(null); // comunero a marcar

  // ── Carga de datos ──────────────────────────────────────────────────────────
  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (estadoFiltro) params.estado = estadoFiltro;
      if (sectorFiltro) params.id_sector = sectorFiltro;
      if (busqueda) params.busqueda = busqueda;

      const [comunerosRes, sectoresRes] = await Promise.all([
        listarComuneros(params),
        listarSectores(),
      ]);
      setComuneros(comunerosRes.datos || []);
      setSectores(sectoresRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [estadoFiltro, sectorFiltro, busqueda]);

  useEffect(() => {
    const timeout = setTimeout(() => cargarDatos(), 400);
    return () => clearTimeout(timeout);
  }, [busqueda]);

  useEffect(() => { cargarDatos(); }, [estadoFiltro, sectorFiltro, cargarDatos]);

  // ── Modales ─────────────────────────────────────────────────────────────────
  const abrirModalCrear = () => {
    setEditando(null);
    setForm({ ...formVacio });
    setErroresForm({});
    setErrorForm('');
    setModalForm('crear');
  };

  const abrirModalCrearSucesor = () => {
    // Abre el formulario de creación de comunero como sucesor del fallecido
    setModalFallecido(null);
    setEditando(null);
    setForm({ ...formVacio });
    setErroresForm({});
    setErrorForm('');
    setModalForm('crear');
  };

  const abrirModalEditar = (comunero) => {
    if (comunero.estado === 'fallecido') return; // No editar fallecidos
    setEditando(comunero);
    setForm({
      cedula: comunero.cedula,
      nombres: comunero.nombres,
      apellidos: comunero.apellidos,
      genero: comunero.genero || 'masculino',
      telefono: comunero.telefono || '',
      correo_electronico: comunero.correo_electronico || '',
      id_sector: comunero.id_sector,
      cantidad_medidores: String(comunero.cantidad_medidores || 1),
      fecha_ingreso: comunero.fecha_ingreso?.split('T')[0] || '',
    });
    setErroresForm({});
    setErrorForm('');
    setModalForm('editar');
  };

  const cerrarModalForm = () => { setModalForm(null); setEditando(null); };

  // ── Validación del formulario ───────────────────────────────────────────────
  const validarForm = () => {
    const errs = {};
    if (!form.cedula || form.cedula.length !== 10) {
      errs.cedula = 'La cédula debe tener 10 dígitos';
    } else if (!validarCedula(form.cedula)) {
      errs.cedula = 'Cédula ecuatoriana no válida';
    }
    if (!form.nombres || form.nombres.trim().length < 2) errs.nombres = 'El nombre debe tener al menos 2 caracteres';
    if (!form.apellidos || form.apellidos.trim().length < 2) errs.apellidos = 'El apellido debe tener al menos 2 caracteres';
    if (form.telefono && !/^09\d{8}$/.test(form.telefono)) errs.telefono = 'Formato: 09XXXXXXXX (10 dígitos)';
    if (form.correo_electronico && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo_electronico)) errs.correo_electronico = 'Correo electrónico no válido';
    if (!form.id_sector) errs.id_sector = 'Debe seleccionar un sector';
    setErroresForm(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Submit crear / editar ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarForm()) return;
    try {
      setLoading(true);
      setErrorForm('');
      if (modalForm === 'crear') {
        await crearComunero(form);
        setSuccess('Comunero creado exitosamente');
      } else {
        await actualizarComunero(editando.id_comunero, form);
        setSuccess('Comunero actualizado exitosamente');
      }
      cerrarModalForm();
      cargarDatos();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setErrorForm(err.response?.data?.mensaje || 'Error al guardar comunero');
    } finally {
      setLoading(false);
    }
  };

  // ── Cambiar estado (desde dropdown) ────────────────────────────────────────
  const handleCambiarEstado = async (comunero, nuevoEstado) => {
    // Confirmar antes de marcar fallecido
    if (nuevoEstado === 'fallecido') {
      setModalFallecido(comunero);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await cambiarEstadoComunero(comunero.id_comunero, nuevoEstado);
      const mensajeBase = res.mensaje || `Estado actualizado`;
      setSuccess(mensajeBase);
      if (res.advertencia) setAdvertencia(res.advertencia);
      cargarDatos();
      setTimeout(() => { setSuccess(''); setAdvertencia(''); }, 5000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cambiar estado');
    } finally {
      setLoading(false);
    }
  };

  // ── Confirmar fallecido ────────────────────────────────────────────────────
  const confirmarFallecido = async () => {
    if (!modalFallecido) return;
    try {
      setLoading(true);
      setError('');
      const res = await cambiarEstadoComunero(modalFallecido.id_comunero, 'fallecido');
      setSuccess(res.mensaje || 'Comunero registrado como fallecido');
      if (res.advertencia) setAdvertencia(res.advertencia);
      cargarDatos();
      setTimeout(() => { setSuccess(''); setAdvertencia(''); }, 5000);
      // Preguntar si se desea registrar al sucesor queda como paso opcional
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar fallecimiento');
    } finally {
      setLoading(false);
    }
  };

  // ── Eliminar ────────────────────────────────────────────────────────────────
  const handleEliminar = async () => {
    if (!modalEliminar) return;
    try {
      setLoading(true);
      setError('');
      await eliminarComunero(modalEliminar.id_comunero);
      setSuccess('Comunero eliminado exitosamente');
      setModalEliminar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar comunero');
      setModalEliminar(null);
    } finally {
      setLoading(false);
    }
  };

  // ── Stats ───────────────────────────────────────────────────────────────────
  const stats = {
    total:     comuneros.length,
    activos:   comuneros.filter((c) => c.estado === 'activo').length,
    jubilados: comuneros.filter((c) => c.estado === 'jubilado').length,
    ausentes:  comuneros.filter((c) => c.estado === 'ausente').length,
    inactivos: comuneros.filter((c) => c.estado === 'inactivo').length,
    fallecidos:comuneros.filter((c) => c.estado === 'fallecido').length,
    conUsuario:comuneros.filter((c) => c.usuario).length,
  };

  // ── Render ──────────────────────────────────────────────────────────────────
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

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-1">Gestión de Comuneros</h1>
          <p className="text-gray-500 text-sm">Administra los miembros de la comunidad</p>
        </div>
        <button
          type="button"
          onClick={abrirModalCrear}
          disabled={bloqueadoOffline}
          title={bloqueadoOffline ? 'No disponible sin conexión' : ''}
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-5 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <IconoAgregar size={18} />
          Nuevo Comunero
        </button>
      </div>

      {/* Alertas */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm flex items-start gap-2">
          <IconoCerrar size={16} className="mt-0.5 flex-shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm flex items-start gap-2">
          <IconoCheck size={16} className="mt-0.5 flex-shrink-0" />
          {success}
        </div>
      )}
      {advertencia && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm">
          ⚠️ {advertencia}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {[
          { label: 'Total',      value: stats.total,     bg: 'from-blue-500 to-blue-600',     text: 'text-blue-100' },
          { label: 'Activos',    value: stats.activos,   bg: 'from-green-500 to-green-600',   text: 'text-green-100' },
          { label: 'Jubilados',  value: stats.jubilados, bg: 'from-indigo-400 to-indigo-600',   text: 'text-indigo-100' },
          { label: 'Ausentes',   value: stats.ausentes,  bg: 'from-amber-400 to-amber-500',   text: 'text-amber-100' },
          { label: 'Inactivos',  value: stats.inactivos, bg: 'from-gray-500 to-gray-600',     text: 'text-gray-200' },
          { label: 'Fallecidos', value: stats.fallecidos,bg: 'from-gray-500 to-gray-600',       text: 'text-gray-200' },
          { label: 'Con Usuario',value: stats.conUsuario,bg: 'from-purple-500 to-purple-600', text: 'text-purple-100' },
        ].map((s) => (
          <div key={s.label} className={`bg-gradient-to-br ${s.bg} rounded-xl shadow p-3 text-white`}>
            <p className={`${s.text} text-xs font-medium mb-1`}>{s.label}</p>
            <p className="text-xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Filtros</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setEstadoFiltro('');
              setSectorFiltro('');
            }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-1 text-xs font-medium"
            title="Limpiar filtros"
          >
            <IconoFiltroLimpiar size={18} />
            <span>Limpiar</span>
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar por nombre, apellido o cédula..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white min-w-[160px]">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="jubilado">Jubilados</option>
            <option value="ausente">Ausentes</option>
            <option value="inactivo">Inactivos</option>
            <option value="fallecido">Fallecidos</option>
          </select>
          <select value={sectorFiltro} onChange={(e) => setSectorFiltro(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white min-w-[160px]">
            <option value="">Todos los sectores</option>
            {sectores.map((s) => (
              <option key={s.id_sector} value={s.id_sector}>{s.nombre_sector}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista */}
      {loading && comuneros.length === 0 ? (
        <div className="text-center py-16">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3" />
          <p className="text-gray-500">Cargando comuneros...</p>
        </div>
      ) : comuneros.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
          <p className="text-gray-500 text-lg mb-1">No se encontraron comuneros</p>
          <p className="text-gray-400 text-sm">Intenta ajustar los filtros de búsqueda</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {comuneros.map((c) => (
            <div
              key={c.id_comunero}
              className={`bg-white rounded-xl shadow-sm border p-3 transition-all ${c.estado === 'fallecido' ? 'border-red-100 opacity-75' : c.estado === 'inactivo' ? 'border-gray-100 opacity-80' : 'border-gray-100 hover:shadow-md'}`}
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="text-lg font-bold text-gray-800">{c.apellidos}, {c.nombres}</h3>
                    <BadgeEstado estado={c.estado} />
                    {c.usuario?.roles?.map((r, i) => (
                      <span key={i} className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                        {r.nombre_rol}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-sm text-gray-600">
                    <p><span className="font-medium text-gray-500">Cédula:</span> {c.cedula}</p>
                    <p><span className="font-medium text-gray-500">Sector:</span> {c.sector?.nombre_sector}</p>
                    <p><span className="font-medium text-gray-500">Teléfono:</span> {c.telefono || '—'}</p>
                    <p><span className="font-medium text-gray-500">Medidores:</span> {c.cantidad_medidores}</p>
                    {c.correo_electronico && (
                      <p className="col-span-2 md:col-span-4 truncate">
                        <span className="font-medium text-gray-500">Correo:</span> {c.correo_electronico}
                      </p>
                    )}
                  </div>

                  {c.estado === 'fallecido' && (
                    <p className="mt-2 text-xs text-red-600 italic">
                      Comunero registrado como fallecido — historial preservado, sin operaciones futuras
                    </p>
                  )}
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  {/* Editar — deshabilitado para fallecidos */}
                  <button
                    type="button"
                    onClick={() => abrirModalEditar(c)}
                    disabled={c.estado === 'fallecido' || bloqueadoOffline}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:text-gray-300 disabled:cursor-not-allowed"
                    title={c.estado === 'fallecido' ? 'No se puede editar un comunero fallecido' : bloqueadoOffline ? 'No disponible sin conexión' : 'Editar'}
                  >
                    <IconoEditar size={18} />
                  </button>

                  {/* Dropdown de estado */}
                  <DropdownEstado comunero={c} onCambiar={handleCambiarEstado} disabled={loading || bloqueadoOffline} />

                  {/* Eliminar */}
                  <button
                    type="button"
                    onClick={() => setModalEliminar(c)}
                    disabled={bloqueadoOffline}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    title={bloqueadoOffline ? 'No disponible sin conexión' : 'Eliminar'}
                  >
                    <IconoEliminar size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal Crear / Editar ─────────────────────────────────────────────── */}
      {modalForm && (
        <FormularioComunero
          titulo={modalForm === 'crear' ? 'Nuevo Comunero' : 'Editar Comunero'}
          form={form}
          setForm={setForm}
          erroresForm={erroresForm}
          sectores={sectores}
          loading={loading}
          error={errorForm}
          onSubmit={handleSubmit}
          onCancelar={cerrarModalForm}
          editando={editando}
          bloqueadoOffline={bloqueadoOffline}
        />
      )}

      {/* ── Modal Confirmar Fallecido ────────────────────────────────────────── */}
      {modalFallecido && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            {/* Cabecera roja */}
            <div className="bg-red-700 rounded-t-2xl px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-xl">✝</div>
                <div>
                  <h2 className="text-lg font-bold">Registrar Fallecimiento</h2>
                  <p className="text-red-200 text-sm">Esta acción es permanente e irreversible</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-2">
                Vas a registrar como fallecido a:
              </p>
              <div className="bg-gray-50 rounded-xl px-3 py-2 mb-4 border border-gray-200">
                <p className="font-bold text-gray-800 text-lg">{modalFallecido.apellidos}, {modalFallecido.nombres}</p>
                <p className="text-sm text-gray-500">Cédula: {modalFallecido.cedula} · Sector: {modalFallecido.sector?.nombre_sector}</p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-5 text-sm text-amber-800 space-y-1">
                <p className="font-semibold">⚠️ Consecuencias:</p>
                <ul className="list-disc list-inside space-y-0.5 text-amber-700">
                  <li>Su historial (aportes y multas) se conserva para auditoría</li>
                  <li>No se generarán nuevos aportes ni multas</li>
                  <li>Su acceso al sistema quedará bloqueado</li>
                  <li>El estado <strong>no podrá revertirse</strong></li>
                </ul>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={confirmarFallecido}
                  disabled={loading || bloqueadoOffline}
                  className="w-full py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-lg font-medium transition-colors disabled:bg-gray-400 text-sm"
                >
                  {loading ? 'Procesando...' : 'Confirmar — Registrar como Fallecido'}
                </button>

                <button
                  type="button"
                  onClick={abrirModalCrearSucesor}
                  disabled={loading || bloqueadoOffline}
                  title={bloqueadoOffline ? 'No disponible sin conexión' : ''}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:bg-gray-400 text-sm"
                >
                  ✚ Registrar Fallecimiento y Agregar Sucesor/Familiar
                </button>

                <button
                  type="button"
                  onClick={() => setModalFallecido(null)}
                  className="w-full py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors text-sm"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Confirmar Eliminación ──────────────────────────────────────── */}
      {modalEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                <IconoEliminar size={20} />
              </div>
              <h2 className="text-xl font-bold text-gray-800">Confirmar Eliminación</h2>
            </div>

            <div className="bg-gray-50 rounded-xl px-3 py-2 mb-4 border border-gray-200">
              <p className="font-bold text-gray-800">{modalEliminar.apellidos}, {modalEliminar.nombres}</p>
              <p className="text-sm text-gray-500">Cédula: {modalEliminar.cedula}</p>
            </div>

            <p className="text-gray-600 text-sm mb-5">
              ¿Está seguro que desea eliminar este comunero? Esta acción <strong>no se puede deshacer</strong>.
              Si tiene registros históricos, la eliminación será bloqueada — considere marcarlo como <em>inactivo</em> o <em>fallecido</em>.
            </p>

            <div className="flex gap-3">
              <button type="button" onClick={() => setModalEliminar(null)}
                className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium">
                Cancelar
              </button>
              <button type="button" onClick={handleEliminar} disabled={loading || bloqueadoOffline}
                className="flex-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:bg-gray-400 text-sm font-medium">
                {loading ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
