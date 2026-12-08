import {
  Alien, TRex, Skull, RobotFace, Sword, Heart, Laugh, Bomb, Moon, Crown, Sunglasses, Clapperboard,
} from "pixelarticons/react";

// Avatares propios del club, uno por género (íconos pixelados sobre un color)
export const AVATARES_CLUB = [
  { id: "alien", Icono: Alien, texto: "Ciencia ficción", color: "cian" },
  { id: "trex", Icono: TRex, texto: "Aventura", color: "amarillo" },
  { id: "calavera", Icono: Skull, texto: "Terror", color: "rojo" },
  { id: "robot", Icono: RobotFace, texto: "Robots", color: "azul" },
  { id: "espada", Icono: Sword, texto: "Fantasía", color: "violeta" },
  { id: "corazon", Icono: Heart, texto: "Romance", color: "rosa" },
  { id: "risa", Icono: Laugh, texto: "Comedia", color: "amarillo" },
  { id: "bomba", Icono: Bomb, texto: "Acción", color: "rojo" },
  { id: "luna", Icono: Moon, texto: "Espacio", color: "azul" },
  { id: "corona", Icono: Crown, texto: "Drama", color: "violeta" },
  { id: "anteojos", Icono: Sunglasses, texto: "Estrella de cine", color: "rosa" },
  { id: "claqueta", Icono: Clapperboard, texto: "Director/a", color: "cian" },
];

const PREDETERMINADO = AVATARES_CLUB[AVATARES_CLUB.length - 1];

// Muestra el avatar: el póster de una película o un avatar del club
export default function Avatar({ avatar, className = "" }) {
  if (avatar?.tipo === "poster" && avatar.poster) {
    return (
      <span className={`avatar ${className}`}>
        <img src={avatar.poster} alt={`Avatar: ${avatar.titulo}`} />
      </span>
    );
  }
  const club = AVATARES_CLUB.find((a) => a.id === avatar?.id) || PREDETERMINADO;
  const { Icono } = club;
  return (
    <span className={`avatar avatar-club c-${club.color} ${className}`} role="img" aria-label={`Avatar: ${club.texto}`}>
      <Icono className="icono" aria-hidden="true" />
    </span>
  );
}
