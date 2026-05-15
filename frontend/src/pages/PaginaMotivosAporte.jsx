import { useState, useEffect, useCallback } from 'react';
import { listarMotivos, listarTiposAporte, crearMotivo, actualizarMotivo, eliminarMotivo } from '../services/servicioAportes';
import { listarComuneros } from '../services/servicioComuneros';
import { IconoAgregar, IconoEliminar, IconoCerrar } from '../utils/iconos';

const formVacio = {
  id_tipo_aporte: '',
  titulo: '',
  descripcion: '',
  monto_base: '',
  es_voluntario: false,
  permite_materiales: false,
  genera_deuda: true,
  fecha_limite: '',
  exceptuados: [],
};

export default function PaginaMotivosAporte() {
  const [motivos, setMotivos] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modal, setModal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ ...formVacio });
  const [comuneros, setComuneros] = useState([]);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      const [motivosRes, tiposRes] = await Promise.all([listarMotivos(), listarTiposAporte()]);
      setMotivos(motivosRes.datos || []);
      setTipos(tiposRes.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const cargarComuneros = async () => {
    try {
      const res = await listarComuneros({ estado: 'activo' });
      setComuneros(res.datos || []);
    } catch { }
  };

  const abrirModalCrear = () => {
    setEditando(null);
    setForm({ ...formVacio });
    setError('');
    setModal('crear');
    if (tipos.length === 0) cargarDatos();
    cargarComuneros();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      const payload = { ...form };
      if (!payload.monto_base) payload.monto_base = null;
      if (!payload.fecha_limite) payload.fecha_limite = null;

      await crearMotivo(payload);
      setSuccess('Motivo de aporte creado exitosamente');
      setModal(null);
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al crear motivo');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Está seguro de eliminar este motivo? No se puede eliminar si tiene pagos registrados.')) return;
    try {
      setLoading(true);
      await eliminarMotivo(id);
      setSuccess('Motivo eliminado exitosamente');
      cargarDatos();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al eliminar');
    } finally {
      setLoading(false);
    }
  };

  const toggleExcluir = (idComunero) => {
    setForm((prev) => ({
      ...prev,
      exceptuados: prev.exceptuados.includes(idComunero)
        ? prev.exceptuados.filter((id) => id !== idComunero)
        : [...prev.exceptuados, idComunero],
    }));
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Motivos de Aporte</h1>
          <p className="text-gray-600">Crea y administra los motivos de aporte para la comunidad</p>
        </div>
        <button onClick={abrirModalCrear} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-colors">
          <IconoAgregar size={20} /> Nuevo Motivo
        </button>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

      {loading && motivos.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : motivos.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600">No hay motivos de aporte registrados</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {motivos.map((m) => (
            <div key={m.id_motivo_aporte} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-gray-800">{m.titulo}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${m.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {m.estado}
                    </span>
                    {m.es_voluntario && <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">Voluntario</span>}
                  </div>
                  <p className="text-gray-600 mb-2">{m.descripcion || 'Sin descripción'}</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600 mb-3">
                    <p><span className="font-medium">Tipo:</span> {m.tipo_aporte?.nombre_tipo_aporte}</p>
                    <p><span className="font-medium">Monto base:</span> {m.monto_base ? `$${Number(m.monto_base).toFixed(2)}` : 'Voluntario'}</p>
                    <p><span className="font-medium">Fecha límite:</span> {m.fecha_limite ? new Date(m.fecha_limite).toLocaleDateString() : 'Sin fecha'}</p>
                    <p><span className="font-medium">Genera deuda:</span> {m.genera_deuda ? 'Sí' : 'No'}</p>
                  </div>
                  {m.resumen && (
                    <div className="flex gap-4 text-sm">
                      <span className="text-green-600">Pagados: {m.resumen.pagados}</span>
                      <span className="text-red-600">En deuda: {m.resumen.en_deuda}</span>
                      <span className="text-blue-600">Total recaudado: ${Number(m.resumen.monto_recaudado).toFixed(2)}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEliminar(m.id_motivo_aporte)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                    <IconoEliminar size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal === 'crear' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Nuevo Motivo de Aporte</h2>
              <button onClick={() => setModal(null)} className="text-gray-500 hover:text-gray-700">
                <IconoCerrar size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Título *</label>
                  <input type="text" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Ej: Cuota anual 2026" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descripción</label>
                  <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Descripción del motivo" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Aporte *</label>
                  <select required value={form.id_tipo_aporte} onChange={(e) => setForm({ ...form, id_tipo_aporte: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    <option value="">Seleccione un tipo</option>
                    {tipos.map((t) => <option key={t.id_tipo_aporte} value={t.id_tipo_aporte}>{t.nombre_tipo_aporte}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monto Base ($)</label>
                  <input type="number" step="0.01" min="0" value={form.monto_base} onChange={(e) => setForm({ ...form, monto_base: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Límite</label>
                  <input type="date" value={form.fecha_limite} onChange={(e) => setForm({ ...form, fecha_limite: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="flex items-end gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.es_voluntario} onChange={(e) => setForm({ ...form, es_voluntario: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Aporte voluntario</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.genera_deuda} onChange={(e) => setForm({ ...form, genera_deuda: e.target.checked })} className="rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Genera deuda</span>
                  </label>
                </div>
              </div>

              {comuneros.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Excluir comuneros (opcional)</h3>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-2">
                    {comuneros.map((c) => (
                      <label key={c.id_comunero} className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer">
                        <input type="checkbox" checked={form.exceptuados.includes(c.id_comunero)} onChange={() => toggleExcluir(c.id_comunero)} className="rounded text-blue-600" />
                        <span className="text-sm">{c.nombres} {c.apellidos} - {c.cedula}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                  {loading ? 'Creando...' : 'Crear Motivo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
