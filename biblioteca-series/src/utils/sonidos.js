// Sonidos retro de Reel Club, hechos con la Web Audio API (sin archivos de audio).
// Cada sonido se arma con osciladores (tonos) y ruido, como en las consolas de 8 bits.
//
// Los navegadores no dejan reproducir audio hasta que la persona interactúa con la página,
// así que el "motor" de audio se crea recién con el primer clic o tecla.
// El botón de silencio se guarda en el navegador para la próxima visita.

const CLAVE = "reelclub-sonido";
const VOLUMEN = 0.18; // volumen general, bajo para que no moleste

let ctx = null; // AudioContext: el "motor" de audio del navegador
let salida = null; // control de volumen general
let ruidoBlanco = null; // buffer de ruido, se crea una sola vez
let activo = leerPreferencia();
const oyentes = new Set(); // componentes que muestran el estado (botón de silencio)

function leerPreferencia() {
  try {
    return localStorage.getItem(CLAVE) !== "off";
  } catch {
    return true;
  }
}

// Se llama con el primer clic o tecla de la persona
function desbloquear() {
  try {
    if (!ctx) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      ctx = new Contexto();
      salida = ctx.createGain();
      salida.gain.value = VOLUMEN;
      salida.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", desbloquear, { capture: true });
  window.addEventListener("keydown", desbloquear, { capture: true });
}

// El "motor" de audio, compartido con la música de fondo (null hasta el primer clic)
export const contextoAudio = () => ctx;

// Solo suena si está activado y el navegador ya habilitó el audio
const listo = () => activo && ctx && ctx.state === "running";

// ---------- Piezas básicas ----------

// Un tono: frecuencia (Hz), cuándo empieza y cuánto dura (segundos)
function tono({ frec, hasta, inicio = 0, dur = 0.1, tipo = "square", vol = 1 }) {
  const t = ctx.currentTime + inicio;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frec, t);
  if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  // Envolvente: sube rápido y se apaga suave, para que no haga "clic"
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(salida);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Un golpe de ruido filtrado (impresora, cassette, clics mecánicos)
function ruido({ inicio = 0, dur = 0.05, vol = 0.6, filtro = "bandpass", frec = 2000 }) {
  if (!ruidoBlanco) {
    ruidoBlanco = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const datos = ruidoBlanco.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + inicio;
  const fuente = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const env = ctx.createGain();
  fuente.buffer = ruidoBlanco;
  f.type = filtro;
  f.frequency.value = frec;
  env.gain.setValueAtTime(vol, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  fuente.connect(f).connect(env).connect(salida);
  fuente.start(t, Math.random() * 0.5);
  fuente.stop(t + dur + 0.02);
}

// ---------- Sonidos de la app ----------

// "Guardar para ver": la impresora del ticket (trrr) y un ding al terminar
export function sonarTicket() {
  if (!listo()) return;
  for (let i = 0; i < 16; i++) {
    ruido({ inicio: i * 0.055, dur: 0.035, vol: 0.5, frec: 3200 + (i % 2) * 600 });
  }
  tono({ frec: 1319, inicio: 0.95, dur: 0.12, vol: 0.5 });
  tono({ frec: 1760, inicio: 1.05, dur: 0.35, tipo: "triangle", vol: 0.7 });
}

// "¡Ya la vi!": el cassette VHS entra en la videocasetera (deslizar + clunk)
export function sonarVhs() {
  if (!listo()) return;
  ruido({ dur: 0.5, vol: 0.25, filtro: "lowpass", frec: 900 });
  tono({ frec: 220, hasta: 110, dur: 0.5, tipo: "triangle", vol: 0.35 });
  ruido({ inicio: 0.62, dur: 0.12, vol: 0.9, filtro: "lowpass", frec: 500 });
  tono({ frec: 90, hasta: 45, inicio: 0.62, dur: 0.18, tipo: "sine", vol: 1 });
  ruido({ inicio: 0.7, dur: 0.03, vol: 0.6, frec: 2500 });
}

// Favorita: dos notas que suben (como un latido feliz)
export function sonarCorazon() {
  if (!listo()) return;
  tono({ frec: 784, dur: 0.09, vol: 0.6 });
  tono({ frec: 1175, inicio: 0.09, dur: 0.18, vol: 0.6 });
}

// Estrellas: cuanto más puntaje, más aguda la nota (de ½ a 5)
export function sonarEstrellas(valor) {
  if (!listo()) return;
  if (!valor) return sonarQuitar();
  const paso = Math.round(valor * 2); // 1 a 10
  const frec = 392 * Math.pow(2, (paso * 2) / 12);
  tono({ frec, dur: 0.08, vol: 0.5 });
  tono({ frec: frec * 1.5, inicio: 0.07, dur: 0.14, tipo: "triangle", vol: 0.5 });
}

// Quitar algo: una nota que baja
export function sonarQuitar() {
  if (!listo()) return;
  tono({ frec: 523, hasta: 196, dur: 0.22, vol: 0.45 });
}

// Error: zumbido grave y corto (bzzt-bzzt)
export function sonarError() {
  if (!listo()) return;
  tono({ frec: 110, dur: 0.12, tipo: "sawtooth", vol: 0.5 });
  tono({ frec: 98, inicio: 0.15, dur: 0.18, tipo: "sawtooth", vol: 0.5 });
}

// "¿Qué veo hoy?": un tic por cada vuelta del rodillo
export function sonarTic() {
  if (!listo()) return;
  ruido({ dur: 0.025, vol: 0.5, frec: 4000 });
  tono({ frec: 1800, dur: 0.02, vol: 0.2 });
}

// "¿Qué veo hoy?": el ta-da cuando sale la elegida
export function sonarPremio() {
  if (!listo()) return;
  [523, 659, 784].forEach((frec, i) => tono({ frec, inicio: i * 0.08, dur: 0.1, vol: 0.5 }));
  tono({ frec: 1047, inicio: 0.24, dur: 0.45, vol: 0.55 });
  tono({ frec: 1568, inicio: 0.24, dur: 0.45, tipo: "triangle", vol: 0.3 });
}

// Confirmación corta al volver a activar el sonido
function sonarActivado() {
  if (!listo()) return;
  tono({ frec: 988, dur: 0.07, vol: 0.5 });
  tono({ frec: 1319, inicio: 0.07, dur: 0.16, vol: 0.5 });
}

// ---------- Activar / silenciar ----------

export const sonidoActivo = () => activo;

export function alternarSonido() {
  activo = !activo;
  try {
    localStorage.setItem(CLAVE, activo ? "on" : "off");
  } catch {
    /* si el navegador no deja guardar, solo vale para esta visita */
  }
  oyentes.forEach((fn) => fn());
  sonarActivado();
}

// Para que React se entere cuando cambia (useSyncExternalStore)
export function suscribirSonido(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
