import { useState, useEffect, useCallback } from 'react';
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
} from '../utils/iconos';
/*
function validarCedula(cedula) {
  if (cedula.length !== 10) return false;
  const digitos = cedula.split('').map(Number);
  const digitoVerificador = digitos[9];
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let d = digitos[i];
    if (i % 2 === 0) {
      d *= 2;
      if (d >= 10) d -= 9;
    }
    suma += d;
  }
  const resultado = 10 - (suma % 10);
  return (resultado === 10 ? 0 : resultado) === digitoVerificador;
}
*/
function validarCedula(cedula) {
  // Validaciones básicas
  if (!/^\d{10}$/.test(cedula)) return false;
  const digitos = cedula.split('').map(Number);

  // El tercer dígito debe ser menor a 6 (según la imagen)
  if (digitos[2] >= 6) return false;
  // Provincia válida (01-24)
  const provincia = parseInt(cedula.substring(0, 2));
  if (provincia < 1 || provincia > 24) return false;

  const digitoVerificador = digitos[9];

  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let d = digitos[i];
    if (i % 2 === 0) {  // índices pares del array 
      d *= 2;
      if (d >= 10) d -= 9; 
    }
    suma += d;
  }
  const ultimoDigito = suma % 10;
  const verificador = ultimoDigito === 0 ? 0 : 10 - ultimoDigito;

  return verificador === digitoVerificador;
}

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

export default function PaginaComuneros() {
  const [comuneros, setComuneros] = useState([]);
  const [sectores, setSectores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [sectorFiltro, setSectorFiltro] = useState('');

  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });
  const [erroresForm, setErroresForm] = useState({});
  const [modalEliminar, setModalEliminar] = useState(null);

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
    const timeout = setTimeout(() => cargarDatos(), 500);
    return () => clearTimeout(timeout);
  }, [busqueda]);

  useEffect(() => {
    cargarDatos();
  }, [estadoFiltro, sectorFiltro, cargarDatos]);

  const abrirModalCrear = () => {
    setEditando(null);
    setForm({ ...formVacio });
    setErroresForm({});
    setError('');
    setModal('crear');
  };

  const abrirModalEditar = (comunero) => {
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
    setError('');
    setModal('editar');
  };

  const validarForm = () => {
    const errs = {};
    if (!form.cedula || form.cedula.length !== 10) {
      errs.cedula = 'La cédula debe tener 10 dígitos';
    } else if (!validarCedula(form.cedula)) {
      errs.cedula = 'Cédula ecuatoriana no válida';
    }
    if (!form.nombres || form.nombres.trim().length < 2) {
      errs.nombres = 'El nombre debe tener al menos 2 caracteres';
    }
    if (!form.apellidos || form.apellidos.trim().length < 2) {
      errs.apellidos = 'El apellido debe tener al menos 2 caracteres';
    }
    if (form.telefono && !/^09\d{8}$/.test(form.telefono)) {
      errs.telefono = 'Formato: 09XXXXXXXX (10 dígitos, inicia con 09)';
    }
    if (form.correo_electronico && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo_electronico)) {
      errs.correo_electronico = 'Correo electrónico no válido';
    }
    if (!form.id_sector) errs.id_sector = 'Debe seleccionar un sector';
    setErroresForm(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarForm()) return;
    try {
      setLoading(true);
      setError('');
      setErroresForm({});

      if (modal === 'crear') {
        await crearComunero(form);
        setSuccess('Comunero creado exitosamente');
      } else {
        await actualizarComunero(editando.id_comunero, form);
        setSuccess('Comunero actualizado exitosamente');
      }
      setModal(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al guardar comunero');
    } finally {
      setLoading(false);
    }
  };

  const handleCambiarEstado = async (comunero) => {
    try {
      setLoading(true);
      setError('');
      const nuevoEstado = comunero.estado === 'activo' ? 'inactivo' : 'activo';
      await cambiarEstadoComunero(comunero.id_comunero, nuevoEstado);
      setSuccess(`Comunero ${nuevoEstado === 'activo' ? 'activado' : 'desactivado'} exitosamente`);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cambiar estado');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!modalEliminar) return;
    try {
      setLoading(true);
      setError('');
      await eliminarComunero(modalEliminar);
      setSuccess('Comunero eliminado exitosamente');
      setModalEliminar(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar comunero');
      setModalEliminar(null);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: comuneros.length,
    activos: comuneros.filter((c) => c.estado === 'activo').length,
    inactivos: comuneros.filter((c) => c.estado === 'inactivo').length,
    conUsuario: comuneros.filter((c) => c.usuario).length,
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestión de Comuneros</h1>
          <p className="text-gray-600">Administra los miembros de la comunidad</p>
        </div>
        <button
          type="button"
          onClick={abrirModalCrear}
          className="w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm sm:text-base"
        >
          <IconoAgregar size={20} />
          Nuevo Comunero
        </button>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-blue-100 text-sm font-medium mb-1">Total</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-green-100 text-sm font-medium mb-1">Activos</p>
          <p className="text-2xl font-bold">{stats.activos}</p>
        </div>
        <div className="bg-gradient-to-br from-gray-500 to-gray-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-gray-100 text-sm font-medium mb-1">Inactivos</p>
          <p className="text-2xl font-bold">{stats.inactivos}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-4 text-white">
          <p className="text-purple-100 text-sm font-medium mb-1">Con Usuario</p>
          <p className="text-2xl font-bold">{stats.conUsuario}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Filtros de Búsqueda</p>
        <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-thin scroll-smooth items-center snap-x md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
          <div className="min-w-[200px] md:min-w-0 flex-shrink-0 snap-start w-full relative">
            <IconoBusqueda className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar por nombre, apellido o cédula..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div className="min-w-[150px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="">Todos los estados</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </div>

          <div className="min-w-[180px] md:min-w-0 flex-shrink-0 snap-start w-full">
            <select
              value={sectorFiltro}
              onChange={(e) => setSectorFiltro(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="">Todos los sectores</option>
              {sectores.map((s) => (
                <option key={s.id_sector} value={s.id_sector}>{s.nombre_sector}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* List */}
      {loading && comuneros.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          <p className="text-gray-600 mt-2">Cargando...</p>
        </div>
      ) : comuneros.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No se encontraron comuneros</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {comuneros.map((c) => (
            <div key={c.id_comunero} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-gray-800">{c.nombres} {c.apellidos}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${c.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {c.estado}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-gray-600 mb-3">
                    <p><span className="font-medium">Cédula:</span> {c.cedula}</p>
                    <p><span className="font-medium">Sector:</span> {c.sector?.nombre_sector}</p>
                    <p><span className="font-medium">Teléfono:</span> {c.telefono || 'N/A'}</p>
                    <p><span className="font-medium">Correo:</span> {c.correo_electronico || 'N/A'}</p>
                    <p><span className="font-medium">Medidores:</span> {c.cantidad_medidores}</p>
                  </div>
                  {c.usuario?.roles?.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-700">Roles:</span>
                      {c.usuario.roles.map((r, i) => (
                        <span key={i} className="px-2 py-1 bg-indigo-100 text-indigo-800 text-xs font-medium rounded">
                          {r.nombre_rol}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button type="button" onClick={() => abrirModalEditar(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Editar">
                    <IconoEditar size={20} />
                  </button>
                  <button type="button" onClick={() => handleCambiarEstado(c)} className={`p-2 rounded-lg transition-colors ${c.estado === 'activo' ? 'text-orange-600 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`} title={c.estado === 'activo' ? 'Desactivar' : 'Activar'}>
                    {c.estado === 'activo' ? <IconoCerrar size={20} /> : <IconoCheck size={20} />}
                  </button>
                  <button type="button" onClick={() => setModalEliminar(c.id_comunero)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                    <IconoEliminar size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-lg">
              <h2 className="text-xl font-bold text-gray-800">
                {modal === 'crear' ? 'Nuevo Comunero' : 'Editar Comunero'}
              </h2>
              <button type="button" onClick={() => setModal(null)} className="text-gray-500 hover:text-gray-700">
                <IconoCerrar size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cédula *</label>
                  <input
                    type="text" required maxLength={10}
                    value={form.cedula}
                    onChange={(e) => setForm({ ...form, cedula: e.target.value.replace(/\D/g, '') })}
                    disabled={modal === 'editar'}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${modal === 'editar' ? 'bg-gray-100 cursor-not-allowed' : ''} ${erroresForm.cedula ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="0123456789"
                  />
                  {erroresForm.cedula && <p className="text-red-500 text-xs mt-1">{erroresForm.cedula}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Género *</label>
                  <select required value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="masculino">masculino</option>
                    <option value="femenino">femenino</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nombres *</label>
                  <input type="text" required value={form.nombres} onChange={(e) => setForm({ ...form, nombres: e.target.value })} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${erroresForm.nombres ? 'border-red-500' : 'border-gray-300'}`} />
                  {erroresForm.nombres && <p className="text-red-500 text-xs mt-1">{erroresForm.nombres}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Apellidos *</label>
                  <input type="text" required value={form.apellidos} onChange={(e) => setForm({ ...form, apellidos: e.target.value })} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${erroresForm.apellidos ? 'border-red-500' : 'border-gray-300'}`} />
                  {erroresForm.apellidos && <p className="text-red-500 text-xs mt-1">{erroresForm.apellidos}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                  <input type="tel" maxLength={10} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${erroresForm.telefono ? 'border-red-500' : 'border-gray-300'}`} placeholder="0987654321" />
                  {erroresForm.telefono && <p className="text-red-500 text-xs mt-1">{erroresForm.telefono}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                  <input type="email" value={form.correo_electronico} onChange={(e) => setForm({ ...form, correo_electronico: e.target.value })} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${erroresForm.correo_electronico ? 'border-red-500' : 'border-gray-300'}`} placeholder="ejemplo@correo.com" />
                  {erroresForm.correo_electronico && <p className="text-red-500 text-xs mt-1">{erroresForm.correo_electronico}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sector *</label>
                  <select required value={form.id_sector} onChange={(e) => setForm({ ...form, id_sector: e.target.value })} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${erroresForm.id_sector ? 'border-red-500' : 'border-gray-300'}`}>
                    <option value="">Seleccione un sector</option>
                    {sectores.map((s) => (
                      <option key={s.id_sector} value={s.id_sector}>{s.nombre_sector}</option>
                    ))}
                  </select>
                  {erroresForm.id_sector && <p className="text-red-500 text-xs mt-1">{erroresForm.id_sector}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cantidad de Medidores</label>
                  <input type="number" min="1" value={form.cantidad_medidores} onChange={(e) => setForm({ ...form, cantidad_medidores: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Ingreso * {editando && <span className="text-xs text-gray-500">(No editable)</span>}</label>
                  <input type="date" required value={form.fecha_ingreso} onChange={(e) => setForm({ ...form, fecha_ingreso: e.target.value })} disabled={!!editando} className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${editando ? 'bg-gray-100 cursor-not-allowed' : 'border-gray-300'}`} />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                  {loading ? 'Guardando...' : modal === 'crear' ? 'Crear' : 'Actualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {modalEliminar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Confirmar Eliminación</h2>
            <p className="text-gray-600 mb-6">
              ¿Está seguro que desea eliminar este comunero? Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setModalEliminar(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
              <button type="button" onClick={handleEliminar} disabled={loading} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                {loading ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
