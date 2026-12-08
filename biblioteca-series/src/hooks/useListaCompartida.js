import { useEffect, useState } from "react";
import { publicarLista, dejarDeCompartir, leerListaCompartida, linkDeLista } from "../services/compartir";

// Maneja la lista compartida del usuario:
// - al entrar, se fija si ya la tenía compartida
// - mientras está compartida, la copia se actualiza sola cuando cambia Mi lista
// - compartir() la publica y dejar() la borra
export default function useListaCompartida(perfil, items, avatar) {
  const uid = perfil?.uid;
  const [compartida, setCompartida] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  // ¿Ya estaba compartida? (al iniciar sesión o cambiar de cuenta)
  useEffect(() => {
    setCompartida(false);
    if (!uid || perfil?.invitado) return;
    leerListaCompartida(uid)
      .then((datos) => setCompartida(!!datos))
      .catch(() => setCompartida(false));
  }, [uid, perfil?.invitado]);

  // Si está compartida, cada cambio de la lista (o del avatar) actualiza la copia.
  // Se espera un segundo y medio para juntar varios cambios seguidos en una sola escritura.
  useEffect(() => {
    if (!compartida || !uid) return;
    const t = setTimeout(() => {
      publicarLista(uid, { nombre: perfil?.nombre, avatar, items }).catch((e) =>
        console.warn("No se pudo actualizar la lista compartida", e)
      );
    }, 1500);
    return () => clearTimeout(t);
  }, [compartida, uid, items, avatar, perfil?.nombre]);

  const compartir = async () => {
    setOcupado(true);
    try {
      await publicarLista(uid, { nombre: perfil?.nombre, avatar, items });
      setCompartida(true);
    } finally {
      setOcupado(false);
    }
  };

  const dejar = async () => {
    setOcupado(true);
    try {
      await dejarDeCompartir(uid);
      setCompartida(false);
    } finally {
      setOcupado(false);
    }
  };

  return { compartida, ocupado, link: uid ? linkDeLista(uid) : "", compartir, dejar };
}
