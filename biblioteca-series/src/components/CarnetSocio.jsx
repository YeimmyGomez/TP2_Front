import { useState } from "react";
import { ChevronDown, Pencil } from "pixelarticons/react";
import { textoEstrellas } from "./Estrellas";
import Avatar from "./Avatar";
import ElegirAvatar from "./ElegirAvatar";
import TapaBoton from "./TapaBoton";
import { nombreTipo } from "../utils/tipo";
import { useAvatar, guardarAvatar } from "../utils/avatar";

// Carnet de socio con estadísticas: se calcula todo a partir de Mi lista
// (lo que ya está guardado en Firebase), sin pedir datos nuevos.

// Rango del socio según cuántas vio (como los niveles de un videojuego)
const RANGOS = [
  { desde: 30, nombre: "Leyenda del videoclub" },
  { desde: 15, nombre: "Crítico/a de sillón" },
  { desde: 5, nombre: "Cinéfilo/a" },
  { desde: 1, nombre: "Espectador/a" },
  { desde: 0, nombre: "Socio/a nuevo/a" },
];

// Mismo número de socio para la misma cuenta (se calcula a partir del uid)
function numeroDeSocio(uid = "") {
  let h = 7;
  for (const c of uid) h = (h * 31 + c.charCodeAt(0)) % 1000000;
  return String(h).padStart(6, "0");
}

const aFecha = (f) => (f?.toDate ? f.toDate() : f instanceof Date ? f : null);

// El género viene como texto ("Drama, Comedia"): se separa y se cuenta cada uno
function generoFavorito(items) {
  const cuenta = {};
  items.forEach((i) =>
    (i.genero || "")
      .split(",")
      .map((g) => g.trim())
      .filter((g) => g && g !== "Sin género")
      .forEach((g) => (cuenta[g] = (cuenta[g] || 0) + 1))
  );
  const [primero] = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
  return primero ? primero[0] : null;
}

export function calcularEstadisticas(items) {
  const vistas = items.filter((i) => i.estado === "vista");
  const porVer = items.filter((i) => i.estado === "porVer");
  const calificadas = vistas.filter((i) => i.calificacion);
  const promedio = calificadas.length
    ? calificadas.reduce((t, i) => t + i.calificacion, 0) / calificadas.length
    : 0;
  const mejor = [...calificadas].sort((a, b) => b.calificacion - a.calificacion)[0] || null;
  const fechas = items.map((i) => aFecha(i.fecha)).filter(Boolean);
  const desde = fechas.length ? new Date(Math.min(...fechas)) : null;

  return {
    vistas: vistas.length,
    porVer: porVer.length,
    peliculas: vistas.filter((i) => i.tipo === "movie").length,
    series: vistas.filter((i) => i.tipo === "series").length,
    favoritas: items.filter((i) => i.favorito).length,
    promedio,
    calificadas: calificadas.length,
    mejor,
    // Si todavía no vio nada, el género sale de lo que tiene para ver
    genero: generoFavorito(vistas.length ? vistas : porVer),
    desde,
    rango: RANGOS.find((r) => vistas.length >= r.desde).nombre,
  };
}

export default function CarnetSocio({ items, perfil, onAbrirFicha }) {
  const [abierto, setAbierto] = useState(true);
  const [verFavoritas, setVerFavoritas] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const avatar = useAvatar(perfil?.uid);
  const e = calcularEstadisticas(items);
  const favoritas = items.filter((i) => i.favorito);
  const nombre = perfil?.invitado ? "Invitado/a" : perfil?.nombre || "Socio/a";

  return (
    <section className="carnet carnet-socio" aria-labelledby="carnet-titulo">
      <div className="carnet-cabecera">
        <div>
          <p className="etiqueta">Carnet de socio</p>
          <h2 className="carnet-marca" id="carnet-titulo">REEL CLUB</h2>
        </div>
        {/* Bobina de película antigua (decorativa, gira despacio) */}
        <span className="bobina" aria-hidden="true" />
      </div>

      <div className="carnet-datos carnet-socio-datos">
        {/* La "foto" del carnet: al tocarla se elige el avatar */}
        <button
          type="button"
          className="carnet-foto"
          onClick={() => setEligiendo(true)}
          aria-label="Cambiar avatar"
          title="Cambiar avatar"
        >
          <Avatar avatar={avatar} />
          <span className="carnet-foto-editar" aria-hidden="true"><Pencil className="icono" /></span>
        </button>
        <div>
          <p className="etiqueta">Socio/a</p>
          <p className="carnet-nombre">{nombre}</p>
          <p className="etiqueta carnet-numero">
            Nº {numeroDeSocio(perfil?.uid)}
            {e.desde && ` · Desde ${e.desde.toLocaleDateString("es-AR", { month: "short", year: "numeric" })}`}
          </p>
        </div>
        <p className="carnet-rango">{e.rango}</p>
        <button
          type="button"
          className={`btn-icono carnet-plegar ${abierto ? "abierto" : ""}`}
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          aria-controls="carnet-estadisticas"
          aria-label={abierto ? "Ocultar estadísticas" : "Ver estadísticas"}
        >
          <ChevronDown className="icono" />
        </button>
      </div>

      {abierto && (
        <dl className="carnet-estadisticas" id="carnet-estadisticas">
          <div>
            <dt>Vistas</dt>
            <dd>{e.vistas}</dd>
            <dd className="carnet-detalle">
              {e.peliculas} pelis · {e.series} series
            </dd>
          </div>
          <div>
            <dt>Por ver</dt>
            <dd>{e.porVer}</dd>
          </div>
          <div>
            <dt>Tu promedio</dt>
            <dd>{e.promedio ? `★ ${e.promedio.toFixed(1)}` : "—"}</dd>
            <dd className="carnet-detalle">
              {e.calificadas ? `${e.calificadas} calificadas` : "Calificá tus vistas"}
            </dd>
          </div>
          <div className="carnet-favoritas">
            <dt>Favoritas</dt>
            <dd>
              <button
                type="button"
                className={`carnet-ver-favoritas ${verFavoritas ? "activo" : ""}`}
                onClick={() => setVerFavoritas((v) => !v)}
                aria-expanded={verFavoritas}
                aria-controls="carnet-lista-favoritas"
              >
                ♥ {e.favoritas}
                <span className="carnet-detalle">{verFavoritas ? "Ocultar" : "Ver"}</span>
              </button>
            </dd>
          </div>
          <div className="carnet-ancho">
            <dt>Género favorito</dt>
            <dd>{e.genero || "Todavía no hay datos"}</dd>
          </div>
          <div className="carnet-ancho">
            <dt>Tu mejor calificada</dt>
            <dd>{e.mejor ? e.mejor.titulo : "Todavía no calificaste ninguna"}</dd>
            {e.mejor && <dd className="carnet-detalle">{textoEstrellas(e.mejor.calificacion)} ★</dd>}
          </div>
        </dl>
      )}

      {/* Las favoritas (de Por ver y de Vistas), al tocar "Favoritas" */}
      {abierto && verFavoritas && (
        <div className="carnet-lista-favoritas" id="carnet-lista-favoritas">
          <h3 className="etiqueta">Tus favoritas ♥</h3>
          {favoritas.length === 0 ? (
            <p className="vacio">Todavía no marcaste favoritas. Tocá el ♥ de cualquier título de tu lista.</p>
          ) : (
            <ul>
              {favoritas.map((i) => (
                <li key={i.id}>
                  <TapaBoton serie={i} onAbrir={onAbrirFicha} className="favorita-tapa" generica />
                  <p className="favorita-titulo">{i.titulo}</p>
                  <p className="etiqueta">
                    {[i.estado === "vista" ? "Vista" : "Por ver", nombreTipo(i.tipo)].filter(Boolean).join(" · ")}
                    {i.calificacion ? ` · ${textoEstrellas(i.calificacion)} ★` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {eligiendo && (
        <ElegirAvatar
          items={items}
          actual={avatar}
          onElegir={(a) => {
            guardarAvatar(perfil?.uid, a);
            setEligiendo(false);
          }}
          onCerrar={() => setEligiendo(false)}
        />
      )}
    </section>
  );
}
