// =============================================================================
// SIGIREC PWA - Servicio de Caché de Datos API
// =============================================================================
// Gestiona la caché de respuestas GET de la API en IndexedDB
// Estrategia: Network First con fallback a datos cacheados
// =============================================================================

import db from '../config/db';

// Tiempo máximo de vida de los datos cacheados (7 días)
const MAX_CACHE_DIAS = 7;

const cacheService = {
  /**
   * Guarda una respuesta de la API en la caché local
   * @param {string} url - URL de la petición (clave única)
   * @param {*} datos - Datos de la respuesta a cachear
   */
  async guardarEnCache(url, datos) {
    try {
      const idUsuario = JSON.parse(localStorage.getItem('usuario') || '{}')?.id_usuario;
      const registro = {
        url,
        datos,
        timestamp: Date.now(),
        id_usuario: idUsuario || null,
      };

      // Upsert: si ya existe la URL, actualizar; si no, insertar
      const existente = await db.cache_api.where('url').equals(url).first();
      if (existente) {
        await db.cache_api.update(existente.id, registro);
      } else {
        await db.cache_api.add(registro);
      }
    } catch (error) {
      console.warn('[CacheService] Error al guardar en caché:', error);
    }
  },

  /**
   * Obtiene datos cacheados para una URL
   * @param {string} url - URL de la petición
   * @returns {{ datos: *, timestamp: number } | null}
   */
  async obtenerDeCache(url) {
    try {
      const registro = await db.cache_api.where('url').equals(url).first();
      if (!registro) return null;

      // Verificar que no haya expirado
      const ahora = Date.now();
      const maxEdad = MAX_CACHE_DIAS * 24 * 60 * 60 * 1000;
      if (ahora - registro.timestamp > maxEdad) {
        await db.cache_api.delete(registro.id);
        return null;
      }

      return { datos: registro.datos, timestamp: registro.timestamp };
    } catch (error) {
      console.warn('[CacheService] Error al leer caché:', error);
      return null;
    }
  },

  /**
   * Calcula la antigüedad de los datos cacheados en formato legible
   * @param {number} timestamp - Timestamp de cuándo se cachearon los datos
   * @returns {string} Texto legible ("hace 5 minutos", "hace 2 horas", etc.)
   */
  obtenerAntiguedad(timestamp) {
    if (!timestamp) return '';

    const ahora = Date.now();
    const diferencia = ahora - timestamp;
    const minutos = Math.floor(diferencia / (1000 * 60));
    const horas = Math.floor(diferencia / (1000 * 60 * 60));
    const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));

    if (minutos < 1) return 'hace unos segundos';
    if (minutos < 60) return `hace ${minutos} minuto${minutos !== 1 ? 's' : ''}`;
    if (horas < 24) return `hace ${horas} hora${horas !== 1 ? 's' : ''}`;
    return `hace ${dias} día${dias !== 1 ? 's' : ''}`;
  },

  /**
   * Elimina entradas de caché más antiguas que el límite configurado
   */
  async limpiarCacheAntiguo() {
    try {
      const limite = Date.now() - MAX_CACHE_DIAS * 24 * 60 * 60 * 1000;
      await db.cache_api.where('timestamp').below(limite).delete();
    } catch (error) {
      console.warn('[CacheService] Error al limpiar caché antiguo:', error);
    }
  },

  /**
   * Limpia toda la caché (usar al cerrar sesión)
   */
  async limpiarTodo() {
    try {
      await db.cache_api.clear();
    } catch (error) {
      console.warn('[CacheService] Error al limpiar toda la caché:', error);
    }
  },
};

export default cacheService;
