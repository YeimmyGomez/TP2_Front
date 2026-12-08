// Avatar del socio: se guarda en el navegador (localStorage), uno por cuenta (uid).
// Puede ser el póster de una película de su lista o uno de los avatares del club.
import { useSyncExternalStore } from "react";

const clave = (uid) => `reelclub-avatar-${uid}`;
const oyentes = new Set();
const cache = {}; // para devolver siempre el mismo objeto (lo pide useSyncExternalStore)

export function leerAvatar(uid) {
  if (!uid) return null;
  if (!(uid in cache)) {
    try {
      cache[uid] = JSON.parse(localStorage.getItem(clave(uid))) || null;
    } catch {
      cache[uid] = null;
    }
  }
  return cache[uid];
}

export function guardarAvatar(uid, avatar) {
  cache[uid] = avatar;
  try {
    if (avatar) localStorage.setItem(clave(uid), JSON.stringify(avatar));
    else localStorage.removeItem(clave(uid));
  } catch {
    /* si no se puede guardar, vale solo para esta visita */
  }
  oyentes.forEach((fn) => fn());
}

function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

// Hook: devuelve el avatar actual y se actualiza cuando cambia
export function useAvatar(uid) {
  return useSyncExternalStore(suscribir, () => leerAvatar(uid));
}
