import { useEffect, useRef, useState } from "react";
import { Shuffle, Play, Reload, Close, ChevronDown } from "pixelarticons/react";
import TapaBoton from "./TapaBoton";
import Tapa from "./Tapa";
import { sonarTic, sonarPremio } from "../utils/sonidos";

const FILTROS = [
  { id: "todo", texto: "Cualquiera" },
  { id: "movie", texto: "Película" },
  { id: "series", texto: "Serie" },
  { id: "favoritas", texto: "Mis favoritas" },
];

const CLAVE = "reelclub-que-veo-hoy"; // se recuerda si la persona la cerró
const MIN_CUADROS = 14; // cuántos cuadros avanza la cinta como mínimo en cada sorteo
const DURACION = 3200; // ms (igual que la transición del CSS)

const leerAbierto = () => {
  try {
    return localStorage.getItem(CLAVE) !== "cerrada";
  } catch {
    return true;
  }
};

// ¿Qué veo hoy? Sortea algo de "Por ver": los pósters pasan por una cinta de película antigua
// que frena de a poco hasta dejar el elegido en el centro, bajo la luz del proyector.
//
// Cómo funciona la cinta: es una sola tira con los títulos repetidos varias veces.
// "pos" es el número de cuadro que queda en el centro; para sortear se elige un cuadro
// más adelante que tenga a la ganadora y el CSS desliza la tira hasta ahí (transition).
export default function QueVeoHoy({ items, onAbrirFicha }) {
  const [abierto, setAbierto] = useState(leerAbierto);
  const [filtro, setFiltro] = useState("todo");
  const [pos, setPos] = useState(null); // cuadro del centro (null = al principio)
  const [girando, setGirando] = useState(false);
  const [elegida, setElegida] = useState(null);
  const tiraRef = useRef(null);
  const finRef = useRef(null); // qué hacer cuando la cinta termina de frenar

  const candidatas = items.filter((i) =>
    filtro === "todo" ? true : filtro === "favoritas" ? i.favorito : i.tipo === filtro
  );
  const n = candidatas.length;
  // La tira repite los títulos las veces necesarias para poder avanzar sin quedarse sin cinta
  const repeticiones = n ? 3 + Math.ceil((MIN_CUADROS + 3) / n) : 0;
  const tira = Array.from({ length: n * repeticiones }, (_, i) => candidatas[i % n]);
  const centro = pos ?? n; // arranca en la segunda vuelta, así hay cuadros a los dos lados

  // Si cambia la cantidad de títulos (filtro o lista), la cinta vuelve al principio
  useEffect(() => {
    setPos(null);
    setGirando(false);
  }, [n, filtro]);

  // Mientras gira: un "tic" cada vez que pasa un cuadro por el centro
  useEffect(() => {
    if (!girando || !tiraRef.current) return;
    const tiraEl = tiraRef.current;
    const cuadroEl = tiraEl.firstElementChild;
    const paso = cuadroEl.offsetWidth + parseFloat(getComputedStyle(tiraEl).columnGap || 0);
    let ultimo = null;
    let id;
    const mirar = () => {
      const x = new DOMMatrixReadOnly(getComputedStyle(tiraEl).transform).m41;
      const cuadro = Math.round((-x - cuadroEl.offsetWidth / 2) / paso);
      if (ultimo !== null && cuadro !== ultimo) sonarTic();
      ultimo = cuadro;
      id = requestAnimationFrame(mirar);
    };
    id = requestAnimationFrame(mirar);
    // Por si el navegador no avisa el final (por ejemplo, con la pestaña en segundo plano)
    const seguro = setTimeout(() => finRef.current?.(), DURACION + 400);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(seguro);
    };
  }, [girando]);

  const cambiarAbierto = (valor) => {
    setGirando(false);
    setAbierto(valor);
    try {
      if (valor) localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, "cerrada");
    } catch {
      /* si no se puede guardar, vale solo para esta visita */
    }
  };

  const sortear = () => {
    if (girando || n === 0) return;
    const ganadora = Math.floor(Math.random() * n);
    setElegida(null);

    // Sin animación si la persona pidió reducir movimiento (o si hay una sola)
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || n === 1) {
      setPos(n + ganadora);
      setElegida(candidatas[ganadora]);
      sonarPremio();
      return;
    }

    // Primer cuadro, al menos MIN_CUADROS más adelante, que tenga a la ganadora
    let destino = centro + MIN_CUADROS;
    while (destino % n !== ganadora) destino++;

    finRef.current = () => {
      finRef.current = null;
      setGirando(false);
      // Vuelve al mismo título en la segunda vuelta (se ve igual porque la tira se repite)
      setPos(n + ganadora);
      setElegida(candidatas[ganadora]);
      sonarPremio();
    };
    setGirando(true);
    // Un cuadro (frame) después, para que el navegador ya tenga la transición puesta al mover la tira
    requestAnimationFrame(() => requestAnimationFrame(() => setPos(destino)));
  };

  // Cerrada: solo una barra, por si alguien no quiere usarla
  if (!abierto) {
    return (
      <button type="button" className="ruleta-barra" onClick={() => cambiarAbierto(true)} aria-expanded="false">
        <Shuffle className="icono" />
        <span>
          <strong>¿Qué veo hoy?</strong>
          <span className="etiqueta">Dejá que el club elija por vos</span>
        </span>
        <ChevronDown className="icono" />
      </button>
    );
  }

  return (
    <section className="ruleta panel" aria-labelledby="ruleta-titulo">
      <div className="ruleta-cabecera">
        <h2 className="titulo" id="ruleta-titulo">¿Qué veo hoy?</h2>
        <button type="button" className="btn-icono" onClick={() => cambiarAbierto(false)}
          aria-label="Cerrar ¿Qué veo hoy?" aria-expanded="true" title="Cerrar">
          <Close className="icono" />
        </button>
      </div>

      <div className="ruleta-filtros" role="group" aria-label="Qué sortear">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip ${filtro === f.id ? "activo" : ""}`}
            aria-pressed={filtro === f.id}
            onClick={() => { setFiltro(f.id); setElegida(null); }}
            disabled={girando}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {/* La cinta de película: perforaciones arriba y abajo, un póster en cada cuadro */}
      <div className={`cinta-pelicula ${girando ? "rodando" : ""} ${elegida ? "ganadora" : ""} ${n ? "" : "vacia"}`}>
        {n ? (
          <ul
            className="cinta-cuadros"
            ref={tiraRef}
            style={{ "--pos": centro }}
            // Solo cuenta el final del movimiento de la tira (no el de un cuadro que se agranda o achica)
            onTransitionEnd={(e) => e.target === e.currentTarget && e.propertyName === "transform" && finRef.current?.()}
            aria-hidden="true"
          >
            {tira.map((serie, i) => (
              <li key={i} className={`cuadro ${!girando && i === centro ? "centro" : ""}`}>
                <Tapa serie={serie} className="cuadro-tapa" generica carga="eager" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="cinta-mensaje">No hay nada para sortear con ese filtro</p>
        )}
        {n > 0 && <span className="cinta-marco" aria-hidden="true" />}
        <span className="cinta-luz" aria-hidden="true" />
      </div>

      {/* Solo el resultado: el único botón es "¡Sortear!" */}
      <p className="cinta-rotulo" aria-live="polite">{elegida ? `▶ ${elegida.titulo}` : ""}</p>

      {elegida && (
        <div className="ruleta-resultado">
          <TapaBoton serie={elegida} onAbrir={onAbrirFicha} className="tapa-mini" generica />
          <div>
            <p className="etiqueta">Esta noche toca...</p>
            <h3>{elegida.titulo}</h3>
            <div className="acciones">
              <button className="btn" onClick={() => onAbrirFicha(elegida)}>
                <Play className="icono" /> Ver ficha
              </button>
              <button className="btn" onClick={sortear}>
                <Reload className="icono" /> Otra
              </button>
            </div>
          </div>
        </div>
      )}

      {!elegida && (
        <button
          type="button"
          className="btn primario btn-grande ruleta-palanca"
          onClick={sortear}
          disabled={girando || n === 0}
        >
          <Shuffle className="icono" /> {girando ? "Rodando la cinta..." : "¡Sortear!"}
        </button>
      )}
    </section>
  );
}
