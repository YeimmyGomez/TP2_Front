import { useEffect, useSyncExternalStore } from "react";
import { Music } from "pixelarticons/react";
import { alternarMusica, musicaActiva, permitirMusica, suscribirMusica } from "../utils/musica";

// Botón para prender o apagar la música de fondo del videoclub.
// Mientras está en pantalla (sesión iniciada) la música puede sonar.
export default function BotonMusica() {
  const activa = useSyncExternalStore(suscribirMusica, musicaActiva);

  useEffect(() => {
    permitirMusica(true);
    return () => permitirMusica(false);
  }, []);

  return (
    <button
      type="button"
      className={`btn btn-sonido btn-musica ${activa ? "" : "apagada"}`}
      onClick={alternarMusica}
      aria-pressed={activa}
      aria-label={activa ? "Apagar la música de fondo" : "Prender la música de fondo"}
      title={activa ? "Apagar la música" : "Prender la música"}
    >
      <Music className="icono" />
    </button>
  );
}
