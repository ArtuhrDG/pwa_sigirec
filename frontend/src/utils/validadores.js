// =============================================================================
// Validadores de formularios - SIGIREC (Frontend)
// =============================================================================

/**
 * Obtener requisitos de contraseña con su estado de cumplimiento.
 * @param {string} contrasena
 * @returns {Array<{id: string, etiqueta: string, cumplido: boolean}>}
 */
export const obtenerRequisitosContrasena = (contrasena) => [
  {
    id: 'longitud',
    etiqueta: 'Mínimo 8 caracteres',
    cumplido: contrasena.length >= 8,
  },
  {
    id: 'letra',
    etiqueta: 'Al menos una letra',
    cumplido: /[a-zA-Z]/.test(contrasena),
  },
  {
    id: 'numero',
    etiqueta: 'Al menos un número',
    cumplido: /[0-9]/.test(contrasena),
  },
  {
    id: 'no-solo-numeros',
    etiqueta: 'No solo números',
    cumplido: !/^[0-9]+$/.test(contrasena),
  },
];

/**
 * Obtener requisitos de nombre de usuario con su estado de cumplimiento.
 * @param {string} nombreUsuario
 * @returns {Array<{id: string, etiqueta: string, cumplido: boolean}>}
 */
export const obtenerRequisitosUsuario = (nombreUsuario) => [
  {
    id: 'longitud',
    etiqueta: 'Mínimo 5 caracteres',
    cumplido: nombreUsuario.length >= 5,
  },
  {
    id: 'formato',
    etiqueta: 'Letras, números y signos (. _ - @)',
    cumplido: /^[a-zA-Z0-9._@-]+$/.test(nombreUsuario),
  },
  {
    id: 'tiene-letra',
    etiqueta: 'Al menos una letra',
    cumplido: /[a-zA-Z]/.test(nombreUsuario),
  },
  {
    id: 'no-solo-numeros',
    etiqueta: 'No solo números',
    cumplido: !/^[0-9]+$/.test(nombreUsuario),
  },
];

/**
 * Verificar si la contraseña cumple todos los requisitos.
 * @param {string} contrasena
 * @returns {boolean}
 */
export const esContrasenaValida = (contrasena) =>
  obtenerRequisitosContrasena(contrasena).every((req) => req.cumplido);

/**
 * Verificar si el nombre de usuario cumple todos los requisitos.
 * @param {string} nombreUsuario
 * @returns {boolean}
 */
export const esUsuarioValido = (nombreUsuario) =>
  obtenerRequisitosUsuario(nombreUsuario).every((req) => req.cumplido);

/**
 * Calcular la fortaleza de la contraseña (0-100).
 * @param {string} contrasena
 * @returns {number}
 */
export const calcularFortalezaContrasena = (contrasena) => {
  let fortaleza = 0;
  if (contrasena.length >= 8) fortaleza += 25;
  if (contrasena.length >= 12) fortaleza += 10;
  if (/[a-z]/.test(contrasena)) fortaleza += 15;
  if (/[A-Z]/.test(contrasena)) fortaleza += 15;
  if (/[0-9]/.test(contrasena)) fortaleza += 15;
  if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(contrasena)) fortaleza += 20;
  return Math.min(fortaleza, 100);
};

/**
 * Obtener el color según la fortaleza.
 * @param {number} fortaleza
 * @returns {string} - 'rojo', 'amarillo' o 'verde'
 */
export const obtenerColorFortaleza = (fortaleza) => {
  if (fortaleza < 40) return 'rojo';
  if (fortaleza < 70) return 'amarillo';
  return 'verde';
};

/**
 * Verificar que el nombre de usuario y la contraseña no sean iguales.
 * @param {string} nombreUsuario
 * @param {string} contrasena
 * @returns {boolean}
 */
export const esUsuarioDiferenteContrasena = (nombreUsuario, contrasena) =>
  nombreUsuario.toLowerCase() !== contrasena.toLowerCase();

/**
 * Obtener el texto de la fortaleza.
 * @param {number} fortaleza
 * @returns {string}
 */
export const obtenerTextoFortaleza = (fortaleza) => {
  if (fortaleza < 40) return 'Débil';
  if (fortaleza < 70) return 'Media';
  return 'Fuerte';
};

/**
 * Normaliza un texto eliminando tildes, diacríticos y convirtiendo a minúsculas.
 * @param {string} texto
 * @returns {string}
 */
export const normalizarTexto = (texto) => {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};
