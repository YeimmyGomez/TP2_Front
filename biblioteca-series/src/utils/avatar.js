// Avatar del socio: el póster de una película de su lista o uno de los avatares del club.
// Se guarda en Firestore (usuarios/{uid}) para que sea el mismo en cualquier dispositivo,
// y también en el navegador (localStorage) para mostrarlo al instante al abrir la app.
import { useSyncExternalStore } from "react";
import { leerAvatarGuardado, guardarAvatarEnNube } from "../services/perfil";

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

// Solo en este navegador (sin tocar Firestore)
function guardarLocal(uid, avatar) {
  cache[uid] = avatar;
  try {
    if (avatar) localStorage.setItem(clave(uid), JSON.stringify(avatar));
    else localStorage.removeItem(clave(uid));
  } catch {
    /* si no se puede guardar, vale solo para esta visita */
  }
  oyentes.forEach((fn) => fn());
}

// Al elegir un avatar: se ve al instante y después se guarda en Firestore.
// Si Firestore falla (por ejemplo, sin conexión), queda guardado igual en este navegador.
export function guardarAvatar(uid, avatar) {
  guardarLocal(uid, avatar);
  guardarAvatarEnNube(uid, avatar).catch((e) => console.warn("No se pudo guardar el avatar en Firebase", e));
}

// Al iniciar sesión: trae el avatar de Firestore. Si allá no hay pero en este navegador sí
// (se eligió antes de guardarse en la nube), se sube el del navegador.
export async function sincronizarAvatar(uid) {
  if (!uid) return;
  try {
    const enNube = await leerAvatarGuardado(uid);
    if (enNube) guardarLocal(uid, enNube);
    else if (leerAvatar(uid)) await guardarAvatarEnNube(uid, leerAvatar(uid));
  } catch (e) {
    console.warn("No se pudo leer el avatar de Firebase", e);
  }
}

function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

// Hook: devuelve el avatar actual y se actualiza cuando cambia
export function useAvatar(uid) {
  return useSyncExternalStore(suscribir, () => leerAvatar(uid));
}
