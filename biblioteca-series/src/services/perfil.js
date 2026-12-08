// ============================================================
// PERFIL — documento "usuarios/{uid}" (solo lo ve y lo modifica su dueño)
// Guarda el avatar del socio para que sea el mismo en cualquier dispositivo.
// ============================================================
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

const docDe = (uid) => doc(db, "usuarios", uid);

export async function leerAvatarGuardado(uid) {
  const snap = await getDoc(docDe(uid));
  return snap.exists() ? snap.data().avatar || null : null;
}

// merge: true → solo cambia el campo avatar, sin tocar el resto del documento
export function guardarAvatarEnNube(uid, avatar) {
  return setDoc(docDe(uid), { avatar: avatar || null }, { merge: true });
}
