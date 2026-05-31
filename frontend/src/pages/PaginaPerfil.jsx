import { useState, useEffect } from 'react';
import { obtenerPerfil, actualizarPerfil } from '../services/servicioPerfil';
import useAuthStore from '../context/authStore';

export default function PaginaPerfil() {
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ telefono: '', correo_electronico: '' });
  const actualizarUsuario = useAuthStore((s) => s.actualizarUsuario);

  const cargarPerfil = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await obtenerPerfil();
      setPerfil(res.datos);
      setForm({
        telefono: res.datos.telefono || '',
        correo_electronico: res.datos.correo_electronico || '',
      });
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cargar perfil');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPerfil();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const res = await actualizarPerfil(form);
      setPerfil(res.datos);
      setSuccess('Perfil actualizado exitosamente');
      setEditando(false);
      actualizarUsuario(res.datos);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full size-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No se encontró información del perfil</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Mi Perfil</h1>
        <p className="text-gray-600">Consulta y actualiza tu información personal</p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cédula</label>
            <p className="text-gray-900 font-medium">{perfil.cedula}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Género</label>
            <p className="text-gray-900 font-medium">{perfil.genero === 'M' ? 'Masculino' : 'Femenino'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombres</label>
            <p className="text-gray-900 font-medium">{perfil.nombres}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Apellidos</label>
            <p className="text-gray-900 font-medium">{perfil.apellidos}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sector</label>
            <p className="text-gray-900 font-medium">{perfil.sector?.nombre_sector}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Medidores</label>
            <p className="text-gray-900 font-medium">{perfil.cantidad_medidores}</p>
          </div>
        </div>

        {editando ? (
          <form onSubmit={handleSubmit} className="border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Editar Información de Contacto</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                <input
                  type="tel" maxLength={10}
                  value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0987654321"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Correo Electrónico</label>
                <input
                  type="email"
                  value={form.correo_electronico}
                  onChange={(e) => setForm({ ...form, correo_electronico: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="ejemplo@correo.com"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => { setEditando(false); setForm({ telefono: perfil.telefono || '', correo_electronico: perfil.correo_electronico || '' }); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-gray-400">
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        ) : (
          <div className="border-t pt-6">
            {perfil.telefono || perfil.correo_electronico ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                  <p className="text-gray-900 font-medium">{perfil.telefono || 'No registrado'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
                  <p className="text-gray-900 font-medium">{perfil.correo_electronico || 'No registrado'}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 mb-4">No has registrado información de contacto.</p>
            )}
            <button type="button" onClick={() => setEditando(true)} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
              Editar Información
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
