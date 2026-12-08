import { useState } from "react";
import { Share, Copy, Close, Check } from "pixelarticons/react";

// Barra para compartir Mi lista con un link de solo lectura
export default function CompartirLista({ invitado, compartida, ocupado, link, onCompartir, onDejar, onError }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Si el navegador no deja copiar, se selecciona el texto para copiarlo a mano
      document.getElementById("link-compartido")?.select();
    }
  };

  const compartir = async () => {
    try {
      await onCompartir();
    } catch (e) {
      onError("No se pudo compartir tu lista", e);
    }
  };

  const dejar = async () => {
    try {
      await onDejar();
    } catch (e) {
      onError("No se pudo dejar de compartir", e);
    }
  };

  if (invitado) {
    return (
      <div className="compartir panel">
        <Share className="icono" aria-hidden="true" />
        <p className="compartir-texto">Para compartir tu lista con un link, guardá tu lista creando una cuenta.</p>
      </div>
    );
  }

  if (!compartida) {
    return (
      <div className="compartir panel">
        <Share className="icono" aria-hidden="true" />
        <p className="compartir-texto">
          <strong>Compartí tu lista</strong>
          <span className="etiqueta">Mandale a alguien lo que tenés para ver y lo que ya viste (solo lectura).</span>
        </p>
        <button type="button" className="btn primario" onClick={compartir} disabled={ocupado}>
          <Share className="icono" /> {ocupado ? "Creando link..." : "Crear link"}
        </button>
      </div>
    );
  }

  return (
    <div className="compartir panel compartida">
      <Share className="icono" aria-hidden="true" />
      <div className="compartir-texto">
        <strong>Tu lista está compartida</strong>
        <span className="etiqueta">Se actualiza sola cuando cambia tu lista.</span>
        <div className="compartir-link">
          <label className="sr-only" htmlFor="link-compartido">Link de tu lista</label>
          <input id="link-compartido" type="text" value={link} readOnly onFocus={(e) => e.target.select()} />
          <button type="button" className="btn" onClick={copiar}>
            {copiado ? <Check className="icono" /> : <Copy className="icono" />} {copiado ? "¡Copiado!" : "Copiar"}
          </button>
        </div>
      </div>
      <button type="button" className="btn-texto" onClick={dejar} disabled={ocupado}>
        <Close className="icono" /> Dejar de compartir
      </button>
    </div>
  );
}
