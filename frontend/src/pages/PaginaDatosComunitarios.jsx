import { useState, useEffect } from 'react';
import { listarCatalogos, crearCatalogos, actualizarCatalogos, eliminarCatalogos } from '../services/servicioCatalogosAdmin';
import { IconoAgregar, IconoEditar, IconoEliminar, IconoCerrar } from '../utils/iconos';

const CONFIG = [
  {
    key: 'sectores',
    label: 'Sectores',
    campos: [
      { key: 'nombre_sector', label: 'Nombre', type: 'text', required: true },
      { key: 'descripcion', label: 'Descripción', type: 'text' },
    ],
  },
  {
    key: 'roles',
    label: 'Roles',
    campos: [
      { key: 'nombre_rol', label: 'Nombre', type: 'text', required: true },
      { key: 'descripcion', label: 'Descripción', type: 'text' },
    ],
  },
  {
    key: 'tiposMovimiento',
    label: 'Tipos de Movimiento',
    campos: [
      { key: 'nombre_tipo_movimiento', label: 'Nombre', type: 'text', required: true },
      { key: 'naturaleza', label: 'Naturaleza', type: 'select', required: true, opciones: ['ingreso', 'egreso'] },
    ],
  },
  {
    key: 'tiposAporte',
    label: 'Tipos de Aporte',
    campos: [
      { key: 'nombre_tipo_aporte', label: 'Nombre', type: 'text', required: true },
      { key: 'descripcion', label: 'Descripción', type: 'text' },
    ],
  },
  {
    key: 'tiposMulta',
    label: 'Tipos de Multa',
    campos: [
      { key: 'nombre_tipo_multa', label: 'Nombre', type: 'text', required: true },
      { key: 'descripcion', label: 'Descripción', type: 'text' },
    ],
  },
];

function CatalogCard({ config }) {
  const [expandido, setExpandido] = useState(false);
  const [datos, setDatos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({});
  const [filtroNaturaleza, setFiltroNaturaleza] = useState('');

  const cargar = async () => {
    try {
      setLoading(true);
      const res = await listarCatalogos(config.key);
      if (res.ok) setDatos(res.datos || []);
    } catch (e) {
      setError('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (expandido) cargar(); }, [expandido, config.key]);

  const abrirModal = (item) => {
    if (item) {
      setEditando(item);
      const vals = {};
      config.campos.forEach((c) => { vals[c.key] = item[c.key] || ''; });
      setForm(vals);
    } else {
      setEditando(null);
      const vals = {};
      config.campos.forEach((c) => { vals[c.key] = ''; });
      setForm(vals);
    }
    setError('');
    setModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (editando) {
        const id = editando[Object.keys(editando).find((k) => k.startsWith('id_'))];
        const res = await actualizarCatalogos(config.key, id, form);
        if (res.ok) setSuccess('Actualizado exitosamente');
      } else {
        const res = await crearCatalogos(config.key, form);
        if (res.ok) setSuccess('Creado exitosamente');
      }
      setModal(false);
      cargar();
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      setError(e.response?.data?.mensaje || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (item) => {
    if (!confirm('¿Eliminar este registro?')) return;
    try {
      setLoading(true);
      const id = item[Object.keys(item).find((k) => k.startsWith('id_'))];
      const res = await eliminarCatalogos(config.key, id);
      if (res.ok) setSuccess('Eliminado exitosamente');
      cargar();
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      setError(e.response?.data?.mensaje || 'Error al eliminar');
    } finally {
      setLoading(false);
    }
  };

  const datosFiltrados = config.key === 'tiposMovimiento' && filtroNaturaleza
    ? datos.filter((d) => d.naturaleza?.trim().toLowerCase() === filtroNaturaleza)
    : datos;

  const getIdField = () => Object.keys(datos[0] || {}).find((k) => k.startsWith('id_')) || 'id';

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="border-b border-gray-200">
        <button type="button" onClick={() => setExpandido(!expandido)} className="w-full flex justify-between items-center px-6 py-4 hover:bg-gray-50">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-800">{config.label}</h3>
            {!expandido && datos.length > 0 && <span className="text-sm text-gray-500">({datos.length})</span>}
          </div>
          <svg className={`w-5 h-5 text-gray-400 transition-transform ${expandido ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {expandido && (
        <div className="p-4">
          {error && <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{error}</div>}
          {success && <div className="mb-3 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm">{success}</div>}

          <div className="flex justify-between items-center mb-4">
            {config.key === 'tiposMovimiento' && (
              <select value={filtroNaturaleza} onChange={(e) => setFiltroNaturaleza(e.target.value)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">
                <option value="">Todos</option>
                <option value="ingreso">Solo Ingresos</option>
                <option value="egreso">Solo Egresos</option>
              </select>
            )}
            <button type="button" onClick={() => abrirModal(null)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1 ml-auto">
              <IconoAgregar size={16} /> Agregar
            </button>
          </div>

          {loading && datos.length === 0 ? (
            <div className="text-center py-8"><div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" /></div>
          ) : datosFiltrados.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No hay registros</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {config.campos.map((c) => <th key={c.key} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{c.label}</th>)}
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {datosFiltrados.map((item) => {
                    const idField = getIdField();
                    return (
                      <tr key={item[idField]} className="hover:bg-gray-50">
                        {config.campos.map((c) => (
                          <td key={c.key} className="px-4 py-2 text-gray-700">
                            {c.key === 'naturaleza' ? (
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item[c.key]?.trim().toLowerCase() === 'ingreso' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {item[c.key]?.trim()}
                              </span>
                            ) : (
                              item[c.key] || '-'
                            )}
                          </td>
                        ))}
                        <td className="px-4 py-2 text-right space-x-1">
                          <button type="button" onClick={() => abrirModal(item)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><IconoEditar size={16} /></button>
                          <button type="button" onClick={() => handleEliminar(item)} className="p-1 text-red-600 hover:bg-red-50 rounded"><IconoEliminar size={16} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-800">{editando ? 'Editar' : 'Nuevo'} {config.label.slice(0, -1)}</h3>
              <button type="button" onClick={() => setModal(false)} className="text-gray-500"><IconoCerrar size={24} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="space-y-3">
                {config.campos.map((c) => (
                  <div key={c.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{c.label}{c.required ? ' *' : ''}</label>
                    {c.type === 'select' ? (
                      <select required={c.required} value={form[c.key] || ''} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Seleccione</option>
                        {c.opciones.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input type="text" required={c.required} value={form[c.key] || ''} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModal(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">{loading ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaginaDatosComunitarios() {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Datos Comunitarios</h1>
        <p className="text-gray-600">Administración de tablas de catálogos del sistema</p>
      </div>
      <div className="space-y-4">
        {CONFIG.map((cfg) => <CatalogCard key={cfg.key} config={cfg} />)}
      </div>
    </div>
  );
}
