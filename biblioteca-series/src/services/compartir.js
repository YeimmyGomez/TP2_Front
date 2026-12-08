// ============================================================
// LISTAS COMPARTIDAS — colección "compartidas/{uid}"
// Una copia de solo lectura de Mi lista, para mandar por link (?lista=uid).
// La puede leer cualquiera que tenga el link; solo la escribe o borra su dueño.
// Consultar: leerListaCompartida · Publicar o actualizar: publicarLista · Eliminar: dejarDeCompartir
// ============================================================
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

const docDe = (uid) => doc(db, "compartidas", uid);

// Solo los datos que hacen falta para mostrarla (Firestore no acepta undefined: se usa null)
const resumir = (i) => ({
  titulo: i.titulo,
  poster: i.poster || null,
  estado: i.estado,
  calificacion: i.calificacion || null,
  favorito: !!i.favorito,
  tipo: i.tipo || null,
  anio: i.anio || null,
});

export function publicarLista(uid, { nombre, avatar, items }) {
  return setDoc(docDe(uid), {
    nombre: nombre || "Socio/a",
    avatar: avatar || null,
    items: items.map(resumir),
    actualizada: serverTimestamp(),
  });
}

export function dejarDeCompartir(uid) {
  return deleteDoc(docDe(uid));
}

export async function leerListaCompartida(uid) {
  const snap = await getDoc(docDe(uid));
  return snap.exists() ? snap.data() : null;
}

export const linkDeLista = (uid) => `${window.location.origin}/?lista=${encodeURIComponent(uid)}`;
