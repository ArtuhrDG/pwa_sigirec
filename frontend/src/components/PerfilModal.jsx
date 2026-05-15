import { useState, useEffect } from 'react';
import { obtenerPerfil, actualizarPerfil } from '../services/servicioPerfil';
import useAuthStore from '../context/authStore';
import { IconoCerrar } from '../utils/iconos';

export default function PerfilModal({ abierto, onCerrar }) {
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ telefono: '', correo_electronico: '' });
  const actualizarUsuario = useAuthStore((s) => s.actualizarUsuario);

  useEffect(() => {
    if (abierto) {
      setLoading(true);
      setEditando(false);
      setError('');
      setSuccess('');
      obtenerPerfil()
        .then((res) => {
          setPerfil(res.datos);
          setForm({ telefono: res.datos.telefono || '', correo_electronico: res.datos.correo_electronico || '' });
        })
        .catch((err) => setError(err.response?.data?.mensaje || 'Error al cargar perfil'))
        .finally(() => setLoading(false));
    }
  }, [abierto]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const res = await actualizarPerfil(form);
      setPerfil(res.datos);
      setSuccess('Perfil actualizado');
      setEditando(false);
      actualizarUsuario(res.datos);
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar');
    } finally {
      setSaving(false);
    }
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onCerrar}>
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-lg">
          <h2 className="text-xl font-bold text-gray-800">Mi Perfil</h2>
          <button onClick={onCerrar} className="text-gray-500 hover:text-gray-700"><IconoCerrar size={24} /></button>
        </div>

        <div className="p-6">
          {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>}
          {success && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>}

          {loading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
          ) : perfil ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div><label className="text-xs text-gray-500">Cédula</label><p className="font-medium">{perfil.cedula}</p></div>
                <div><label className="text-xs text-gray-500">Género</label><p className="font-medium">{perfil.genero === 'M' ? 'Masculino' : 'Femenino'}</p></div>
                <div className="col-span-2"><label className="text-xs text-gray-500">Nombre Completo</label><p className="font-medium">{perfil.nombres} {perfil.apellidos}</p></div>
                <div><label className="text-xs text-gray-500">Sector</label><p className="font-medium">{perfil.sector?.nombre_sector}</p></div>
                <div><label className="text-xs text-gray-500">Medidores</label><p className="font-medium">{perfil.cantidad_medidores}</p></div>
              </div>

              {editando ? (
                <form onSubmit={handleSubmit} className="border-t pt-4">
                  <h3 className="font-semibold text-gray-700 mb-3">Editar Contacto</h3>
                  <div className="space-y-3 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                      <input type="tel" maxLength={10} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value.replace(/\D/g, '') })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
                      <input type="email" value={form.correo_electronico} onChange={(e) => setForm({ ...form, correo_electronico: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => { setEditando(false); setForm({ telefono: perfil.telefono || '', correo_electronico: perfil.correo_electronico || '' }); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancelar</button>
                    <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:bg-gray-400">{saving ? 'Guardando...' : 'Guardar'}</button>
                  </div>
                </form>
              ) : (
                <div className="border-t pt-4">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div><label className="text-xs text-gray-500">Teléfono</label><p className="font-medium">{perfil.telefono || 'No registrado'}</p></div>
                    <div><label className="text-xs text-gray-500">Correo</label><p className="font-medium">{perfil.correo_electronico || 'No registrado'}</p></div>
                  </div>
                  <button onClick={() => setEditando(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors">Editar Información</button>
                </div>
              )}
            </>
          ) : <p className="text-gray-500 text-center py-8">No se encontró información</p>}
        </div>
      </div>
    </div>
  );
}
