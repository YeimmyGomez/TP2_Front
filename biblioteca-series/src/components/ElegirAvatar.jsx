import { useEffect } from "react";
import { Close } from "pixelarticons/react";
import Avatar, { AVATARES_CLUB } from "./Avatar";

// Ventana para elegir el avatar, al estilo de los perfiles de las plataformas de streaming:
// pósters de las películas de tu lista (primero las favoritas) o avatares del club.
export default function ElegirAvatar({ items, actual, onElegir, onCerrar }) {
  // Cerrar con Escape
  useEffect(() => {
    const alTeclear = (e) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [onCerrar]);

  const conPoster = items
    .filter((i) => i.poster)
    .sort((a, b) => Number(!!b.favorito) - Number(!!a.favorito))
    .slice(0, 24);

  const esActual = (a) =>
    actual && (a.tipo === "poster" ? actual.poster === a.poster : actual.tipo === "club" && actual.id === a.id);

  const opcion = (a, texto) => (
    <li key={a.tipo === "poster" ? a.poster : a.id}>
      <button
        type="button"
        className={`avatar-opcion ${esActual(a) ? "elegido" : ""}`}
        onClick={() => onElegir(a)}
        aria-pressed={!!esActual(a)}
      >
        <Avatar avatar={a} />
        <span className="avatar-nombre">{texto}</span>
      </button>
    </li>
  );

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal panel elegir-avatar"
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="btn-icono ficha-cerrar" onClick={onCerrar} aria-label="Cerrar" autoFocus>
          <Close className="icono" />
        </button>
        <h2 className="titulo" id="avatar-titulo">¿Quién está mirando?</h2>
        <p className="etiqueta">Elegí el avatar de tu carnet de socio</p>

        <h3 className="avatar-seccion">De tus películas</h3>
        {conPoster.length ? (
          <ul className="avatar-grilla">
            {conPoster.map((i) => opcion({ tipo: "poster", poster: i.poster, titulo: i.titulo }, i.titulo))}
          </ul>
        ) : (
          <p className="vacio">Guardá películas en tu lista para usar sus pósters como avatar.</p>
        )}

        <h3 className="avatar-seccion">Avatares del club</h3>
        <ul className="avatar-grilla">
          {AVATARES_CLUB.map((a) => opcion({ tipo: "club", id: a.id }, a.texto))}
        </ul>
      </div>
    </div>
  );
}
