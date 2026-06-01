// =============================================================================
// SIGIREC PWA - Service Worker personalizado
// =============================================================================
// Estrategias:
//   - Cache First: Application Shell (JS, CSS, HTML, imágenes, fuentes)
//   - Network First: Datos API (GET requests)
//   - Sin caché: Mutaciones (POST, PUT, PATCH, DELETE)
// Sincronización en segundo plano (Background Sync)
// Notificaciones Push
// =============================================================================

const CACHE_STATIC = 'sigirec-static-v2';
const CACHE_API = 'sigirec-api-v2';
const SYNC_TAG = 'sigirec-sync';

// Archivos a precachear (inyectado por Workbox en build)
const PRECACHE = self.__WB_MANIFEST || [];

// =============================================================================
// INSTALACIÓN
// =============================================================================
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC).then((cache) => {
      // Filtrar duplicados para evitar error de duplicate requests en Cache.addAll
      const urlsUnicas = [...new Set(PRECACHE.map((entry) => entry.url || entry))];
      return cache.addAll(urlsUnicas);
    })
  );
  self.skipWaiting();
});

// =============================================================================
// ACTIVACIÓN — Limpiar cachés antiguas
// =============================================================================
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_STATIC && key !== CACHE_API)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// =============================================================================
// INTERCEPCIÓN DE PETICIONES (FETCH)
// =============================================================================
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Solo interceptar peticiones HTTP/HTTPS
  if (!url.protocol.startsWith('http')) return;

  // Ignorar peticiones a APIs externas (Google Fonts, etc.)
  if (url.origin !== self.location.origin && !url.pathname.startsWith('/api/')) return;

  // API calls GET: Network First con fallback a caché
  if (url.pathname.startsWith('/api/') && request.method === 'GET') {
    event.respondWith(networkFirstAPI(request));
    return;
  }

  // API calls mutaciones (POST/PUT/PATCH/DELETE): No cachear, dejar pasar
  if (url.pathname.startsWith('/api/') && request.method !== 'GET') {
    return; // Sin intervención del SW, la app maneja offline via syncQueue
  }

  // Static assets del mismo origen: Cache First
  event.respondWith(cacheFirst(request));
});

// =============================================================================
// ESTRATEGIAS DE CACHE
// =============================================================================

// Cache First: para assets estáticos (JS, CSS, imágenes, HTML)
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_STATIC);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    // Para navegación (HTML), devolver la página principal cacheada para SPA
    if (request.mode === 'navigate') {
      const cachedIndex = await caches.match('/index.html');
      if (cachedIndex) return cachedIndex;
    }

    return new Response('Sin conexión', { status: 503, statusText: 'Service Unavailable' });
  }
}

// Network First para API: intenta red primero, si falla sirve caché con metadatos
async function networkFirstAPI(request) {
  const timeout = 8000; // 8 segundos
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(request, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      // Guardar en caché API con timestamp
      const cache = await caches.open(CACHE_API);
      const responseConMeta = response.clone();
      cache.put(request, responseConMeta);
    }
    return response;
  } catch (error) {
    clearTimeout(timeoutId);

    // Intentar servir desde caché
    const cached = await caches.match(request);
    if (cached) {
      // Clonar la respuesta cacheada y agregar headers indicando origen
      const headers = new Headers(cached.headers);
      headers.set('X-Served-From', 'cache');
      headers.set('X-Cached-At', String(Date.now()));

      const body = await cached.blob();
      return new Response(body, {
        status: cached.status,
        statusText: cached.statusText,
        headers,
      });
    }

    // Sin caché disponible
    return new Response(
      JSON.stringify({ ok: false, offline: true, mensaje: 'Sin conexión a internet' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// =============================================================================
// SINCRONIZACIÓN EN SEGUNDO PLANO (Background Sync)
// =============================================================================
self.addEventListener('sync', (event) => {
  if (event.tag === SYNC_TAG) {
    event.waitUntil(procesarSync());
  }
});

async function procesarSync() {
  try {
    // Notificar a todas las ventanas/clients para que disparen la sincronización
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      client.postMessage({ tipo: 'BACKGROUND_SYNC' });
    }
  } catch (error) {
    console.error('[SW] Error en Background Sync:', error);
  }
}

// =============================================================================
// NOTIFICACIONES PUSH
// =============================================================================
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let titulo = 'SIGIREC';
  let opciones = {
    body: 'Nueva notificación',
    icon: '/web-app-manifest-192x192.png',
    badge: '/web-app-manifest-192x192.png',
    vibrate: [200, 100, 200],
    data: { url: '/' },
    actions: [
      { action: 'abrir', title: 'Abrir' },
      { action: 'cerrar', title: 'Cerrar' },
    ],
  };

  try {
    const data = event.data.json();
    titulo = data.titulo || data.title || titulo;
    opciones.body = data.mensaje || data.body || opciones.body;
    if (data.url) opciones.data.url = data.url;
  } catch {
    opciones.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(titulo, opciones)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'cerrar') return;

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        if (clientList.length > 0) {
          const client = clientList[0];
          client.focus();
          if (event.notification.data?.url) {
            client.navigate(event.notification.data.url);
          }
        } else {
          clients.openWindow(event.notification.data?.url || '/');
        }
      })
  );
});

// =============================================================================
// MENSAJES DESDE LA APLICACIÓN
// =============================================================================
self.addEventListener('message', (event) => {
  if (event.data?.tipo === 'REGISTRAR_SYNC') {
    self.registration.sync.register(SYNC_TAG).catch(() => {});
  }
});
