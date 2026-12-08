import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "pixelarticons/react";
import { alternarSonido, sonidoActivo, suscribirSonido } from "../utils/sonidos";

// Botón para activar o silenciar los sonidos de la app
export default function BotonSonido() {
  const activo = useSyncExternalStore(suscribirSonido, sonidoActivo);
  return (
    <button
      type="button"
      className="btn btn-sonido"
      onClick={alternarSonido}
      aria-pressed={!activo}
      aria-label={activo ? "Silenciar sonidos" : "Activar sonidos"}
      title={activo ? "Silenciar sonidos" : "Activar sonidos"}
    >
      {activo ? <Volume2 className="icono" /> : <VolumeX className="icono" />}
    </button>
  );
}
