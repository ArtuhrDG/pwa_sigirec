// =============================================================================
// Componente BarraFortalezaContrasena - SIGIREC
// =============================================================================

import {
  calcularFortalezaContrasena,
  obtenerColorFortaleza,
  obtenerTextoFortaleza,
} from '../utils/validadores';

const clasesColor = {
  rojo: 'bg-red-500',
  amarillo: 'bg-yellow-500',
  verde: 'bg-green-500',
};

const clasesTexto = {
  rojo: 'text-red-700',
  amarillo: 'text-yellow-700',
  verde: 'text-green-700',
};

export default function BarraFortalezaContrasena({ contrasena }) {
  if (!contrasena) return null;

  const fortaleza = calcularFortalezaContrasena(contrasena);
  const color = obtenerColorFortaleza(fortaleza);
  const texto = obtenerTextoFortaleza(fortaleza);

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-600">Fortaleza:</span>
        <span className={`text-xs font-semibold ${clasesTexto[color]}`}>
          {texto}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-300 ${clasesColor[color]}`}
          style={{ width: `${fortaleza}%` }}
        />
      </div>
    </div>
  );
}
