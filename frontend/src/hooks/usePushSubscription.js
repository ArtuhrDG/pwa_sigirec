import { useState, useCallback } from 'react';
import { obtenerVapidKey, suscribirPush, desuscribirPush } from '../services/servicioNotificaciones';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return new Uint8Array([...rawData].map((c) => c.charCodeAt(0)));
}

export default function usePushSubscription() {
  const [estado, setEstado] = useState(() => {
    if (typeof Notification === 'undefined') return 'no-soportado';
    if (Notification.permission === 'granted') return 'activo';
    if (Notification.permission === 'denied') return 'denegado';
    return 'inactivo';
  });

  const registrarSw = useCallback(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    if (registrations.length > 0) return registrations[0];
    const reg = await navigator.serviceWorker.register('/sw.js');
    return reg;
  }, []);

  const verificarYSubscribir = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setEstado('no-soportado');
      return;
    }

    if (Notification.permission === 'denied') {
      setEstado('denegado');
      return;
    }

    setEstado('solicitando');

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setEstado('denegado');
        return;
      }
    }

    try {
      const registration = await registrarSw();
      const existingSub = await registration.pushManager.getSubscription();
      if (existingSub) {
        setEstado('activo');
        return;
      }

      const { publicKey } = await obtenerVapidKey();
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      await suscribirPush(subscription);
      setEstado('activo');
    } catch {
      setEstado('activo');
    }
  }, [registrarSw]);

  const desubscribir = useCallback(async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await desuscribirPush(sub.endpoint);
          await sub.unsubscribe();
        }
      }
      setEstado('inactivo');
    } catch {
      setEstado('inactivo');
    }
  }, []);

  return { estado, verificarYSubscribir, desubscribir };
}
