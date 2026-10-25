import { useState, useEffect } from 'react';
import { listarPeriodos, obtenerPeriodoActivo } from '../services/servicioPeriodo';

export default function SelectorPeriodo({ value, onChange, label = 'Periodo' }) {
  const [periodos, setPeriodos] = useState([]);
  const [activo, setActivo] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        const [resActivo, resTodos] = await Promise.all([
          obtenerPeriodoActivo(),
          listarPeriodos(),
        ]);
        const activoDatos = resActivo.datos || null;
        const todosDatos = resTodos.datos || [];
        setActivo(activoDatos);
        setPeriodos(todosDatos);
        
        if (value) {
          setSeleccionado(value.id_periodo_gestion);
        } else {
          setSeleccionado(activoDatos?.id_periodo_gestion || null);
          if (onChange && activoDatos) onChange(activoDatos);
        }
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    cargar();
  }, []);

  useEffect(() => {
    if (value) {
      setSeleccionado(value.id_periodo_gestion);
    }
  }, [value]);

  const handleChange = (e) => {
    const id = parseInt(e.target.value);
    setSeleccionado(id);
    const periodo = periodos.find((p) => p.id_periodo_gestion === id);
    if (periodo && onChange) onChange(periodo);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span className="inline-block size-3 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
        Cargando periodos...
      </div>
    );
  }

  if (periodos.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium text-gray-600 whitespace-nowrap">{label}:</label>
      <select
        value={seleccionado ?? ''}
        onChange={handleChange}
        className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        {periodos.map((p) => (
          <option key={p.id_periodo_gestion} value={p.id_periodo_gestion}>
            {p.anio} — {p.estado === 'activo' ? 'Activo' : 'Cerrado'}
          </option>
        ))}
      </select>
      {activo && seleccionado === activo.id_periodo_gestion && (
        <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Actual</span>
      )}
      {activo && seleccionado !== activo.id_periodo_gestion && (
        <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">Histórico</span>
      )}
    </div>
  );
}