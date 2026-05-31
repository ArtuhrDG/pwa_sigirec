import { useState, useEffect } from 'react';

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // 1. Detectar si ya se está ejecutando en modo standalone (instalada)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches 
      || window.navigator.standalone 
      || document.referrer.includes('android-app://');
    
    if (isStandalone) return;

    // 2. Detectar si es un dispositivo iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(ios);

    // 3. Control de frecuencia (3 días de gracia si el usuario pulsa "Ahora no")
    const verificarFrecuencia = () => {
      const ignorado = localStorage.getItem('pwa_install_ignorado');
      const timestampIgnorado = localStorage.getItem('pwa_install_ignorado_time');
      if (!ignorado) return true;
      
      const hoy = Date.now();
      const tresDias = 3 * 24 * 60 * 60 * 1000;
      return timestampIgnorado && (hoy - Number(timestampIgnorado) > tresDias);
    };

    // 4. Registrar evento de instalación para Android/Windows
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);

      if (verificarFrecuencia()) {
        const timer = setTimeout(() => setMostrarModal(true), 3000);
        return () => clearTimeout(timer);
      }
    };

    // 5. Para iOS, como no hay evento, abrimos el modal tras un retraso si cumple frecuencia
    if (ios && verificarFrecuencia()) {
      const timer = setTimeout(() => setMostrarModal(true), 4000);
      return () => clearTimeout(timer);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleIgnorar = () => {
    localStorage.setItem('pwa_install_ignorado', 'true');
    localStorage.setItem('pwa_install_ignorado_time', String(Date.now()));
    setMostrarModal(false);
  };

  const handleInstalar = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('Usuario aceptó instalar la PWA');
    }
    setDeferredPrompt(null);
    setMostrarModal(false);
  };

  if (!mostrarModal) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden animate-slide-up sm:animate-fade-in">
        {/* Encabezado Visual */}
        <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-6 text-white text-center relative">
          <button
            type="button"
            onClick={handleIgnorar}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-all text-xs font-semibold"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
          
          <div className="size-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/20 shadow-inner">
            <svg className="size-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">Lleva SIGIREC en tu Celular</h2>
          <p className="text-indigo-100 text-xs mt-1">Nuestra Aplicación Oficial de Gestión Comunitaria</p>
        </div>

        {/* Contenido / Cuerpo del Modal */}
        <div className="p-6">
          <p className="text-gray-600 text-sm leading-relaxed text-center sm:text-left mb-6">
            Instala la aplicación para revisar tus cuentas, registrar tus aportes y recibir notificaciones importantes de la comunidad de forma directa, incluso en zonas con baja señal de internet.
          </p>

          {isIOS ? (
            /* Guía para iOS (Safari) */
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 text-center sm:text-left">Instrucciones para iPhone / iPad</h3>
              <ol className="space-y-3 text-xs text-slate-600">
                <li className="flex items-center gap-3">
                  <span className="size-5 flex items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold flex-shrink-0">1</span>
                  <span>
                    Presiona el botón de <strong>Compartir</strong> en la barra inferior de Safari:
                    <span className="inline-flex items-center justify-center bg-white border border-slate-200 rounded p-1 ml-1 text-slate-700">
                      <svg className="size-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 10.742l5.16-2.58m0 0A3 3 0 1014 4.05a3 3 0 00-1.156 5.856l-5.16 2.58m0 0a3 3 0 100 5.688l5.16-2.58m0 0A3 3 0 1014 13.95a3 3 0 00-1.156 5.856L8.684 13.258" />
                      </svg>
                    </span> o 
                    <span className="inline-flex items-center justify-center bg-white border border-slate-200 rounded p-1 ml-1 text-slate-700">
                      <svg className="size-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    </span>
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="size-5 flex items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold flex-shrink-0">2</span>
                  <span>Desliza hacia abajo y selecciona la opción <strong>Agregar a Inicio</strong>.</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="size-5 flex items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold flex-shrink-0">3</span>
                  <span>Presiona <strong>Agregar</strong> en la esquina superior derecha.</span>
                </li>
              </ol>
            </div>
          ) : null}

          {/* Acciones */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleIgnorar}
              className="w-full sm:flex-1 order-2 sm:order-1 justify-center text-center px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-all"
            >
              Ahora no
            </button>
            {!isIOS ? (
              <button
                type="button"
                onClick={handleInstalar}
                className="w-full sm:flex-1 order-1 sm:order-2 justify-center text-center px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
              >
                <svg className="size-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Descargar App
              </button>
            ) : (
              <button
                type="button"
                onClick={handleIgnorar}
                className="w-full sm:flex-1 order-1 sm:order-2 justify-center text-center px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
              >
                Entendido
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
