import { useState, useRef, useEffect } from 'react';
import { normalizarTexto } from '../utils/validadores';

export default function SelectConBusqueda({ value, onChange, opciones, placeholder, disabled }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const ref = useRef(null);

  const seleccionado = opciones.find((o) => String(o.valor) === String(value));

  const filtradas = busqueda
    ? opciones.filter((o) => {
        const q = normalizarTexto(busqueda);
        return normalizarTexto(o.label).includes(q) || normalizarTexto(o.busqueda || '').includes(q);
      })
    : opciones;

  useEffect(() => {
    const cerrar = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    document.addEventListener('mousedown', cerrar);
    return () => document.removeEventListener('mousedown', cerrar);
  }, []);

  useEffect(() => {
    if (!abierto) setBusqueda('');
  }, [abierto]);

  return (
    <div ref={ref} className="relative">
      <div
        className={`w-full px-4 py-2 border border-gray-300 rounded-lg bg-white cursor-pointer flex justify-between items-center ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'hover:border-gray-400'}`}
        onClick={() => { if (!disabled) setAbierto(!abierto); }}
      >
        <span className={seleccionado ? 'text-gray-900' : 'text-gray-400'}>
          {seleccionado ? seleccionado.label : placeholder || 'Seleccione...'}
        </span>
        <svg className={`w-4 h-4 text-gray-400 transition-transform ${abierto ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {abierto && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 flex flex-col">
          <div className="p-2 border-b sticky top-0 bg-white">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar..."
              className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-blue-400"
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {filtradas.length === 0 ? (
              <p className="px-3 py-2 text-sm text-gray-400">Sin resultados</p>
            ) : (
              filtradas.map((o) => (
                <div
                  key={o.valor}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 ${String(o.valor) === String(value) ? 'bg-blue-100 font-medium' : ''}`}
                  onClick={() => { onChange(o.valor); setAbierto(false); }}
                >
                  {o.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
