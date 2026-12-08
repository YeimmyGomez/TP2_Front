import { useEffect, useState } from "react";
import { Clock, Eye, Home as HomeIcon } from "pixelarticons/react";
import { leerListaCompartida } from "../services/compartir";
import Avatar from "./Avatar";
import Tapa from "./Tapa";
import Cargando from "./Cargando";
import { textoEstrellas } from "./Estrellas";

// Lista de otro socio, abierta desde un link (?lista=uid). Solo lectura: no hace falta iniciar sesión.
export default function ListaCompartida({ id, onSalir }) {
  const [datos, setDatos] = useState(undefined); // undefined = cargando, null = no existe

  useEffect(() => {
    leerListaCompartida(id)
      .then(setDatos)
      .catch((e) => {
        console.warn("No se pudo leer la lista compartida", e);
        setDatos(null);
      });
  }, [id]);

  if (datos === undefined) return <Cargando />;

  if (datos === null) {
    return (
      <section className="panel lista-compartida">
        <div className="filtro-vacio">
          <p className="cartel-vacio">Esta lista no está disponible</p>
          <p className="etiqueta">Puede que su dueño o dueña haya dejado de compartirla.</p>
          <button type="button" className="btn primario" onClick={onSalir}>
            <HomeIcon className="icono" /> Ir a Reel Club
          </button>
        </div>
      </section>
    );
  }

  const porVer = datos.items.filter((i) => i.estado === "porVer");
  const vistas = datos.items.filter((i) => i.estado === "vista");

  const estante = (titulo, Icono, lista) => (
    <section className="compartida-estante">
      <h3 className="titulo"><Icono className="icono" /> {titulo} <span className="cartel-cuenta">{lista.length}</span></h3>
      {lista.length === 0 ? (
        <p className="etiqueta">Nada por acá todavía.</p>
      ) : (
        <ul className="compartida-grilla">
          {lista.map((i, n) => (
            <li key={n}>
              <Tapa serie={i} className="compartida-tapa" generica />
              <p className="compartida-titulo">{i.favorito && <span className="compartida-fav" aria-label="Favorita">♥ </span>}{i.titulo}</p>
              {i.calificacion && <p className="etiqueta">{textoEstrellas(i.calificacion)} ★</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <section className="panel lista-compartida" aria-labelledby="compartida-titulo">
      <div className="compartida-cabecera">
        <Avatar avatar={datos.avatar} />
        <div>
          <p className="etiqueta">Lista compartida · Solo lectura</p>
          <h2 className="titulo" id="compartida-titulo">La lista de {datos.nombre}</h2>
        </div>
      </div>
      {estante("Por ver", Clock, porVer)}
      {estante("Vistas", Eye, vistas)}
      <button type="button" className="btn primario btn-grande" onClick={onSalir}>
        <HomeIcon className="icono" /> Armá tu propia lista en Reel Club
      </button>
    </section>
  );
}
