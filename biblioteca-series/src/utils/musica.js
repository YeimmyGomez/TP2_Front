// Música de fondo de Reel Club: un loop original al estilo de las bandas sonoras épicas
// de películas espaciales: fanfarria de bronces, cuerdas, timbales y redoblante de marcha.
// Melodía propia (no copia ningún tema real). Compuesto con código: no usa archivos de audio,
// cada nota se genera con la Web Audio API.
//
// - Suena muy bajito y solo con la sesión iniciada.
// - Empieza después de un clic (los navegadores no dejan reproducir audio antes).
// - Se pausa si cambiás de pestaña y la preferencia se guarda en el navegador.

import { contextoAudio } from "./sonidos";

const CLAVE = "reelclub-musica";
const VOLUMEN = 0.07; // muy bajito
const TEMPO = 108; // pulsos por minuto: paso de marcha
const PULSO = 60 / TEMPO; // duración de un pulso en segundos
const COMPAS = PULSO * 4; // 4 pulsos por compás

// Acordes (8 compases). Números = notas MIDI (60 = Do central).
// Do – La♭ – Si♭ – Do es la cadencia "heroica" típica de las películas de aventuras.
const ACORDES = [
  { bajo: 36, notas: [55, 60, 64] }, // C
  { bajo: 44, notas: [56, 60, 63] }, // Ab
  { bajo: 46, notas: [58, 62, 65] }, // Bb
  { bajo: 36, notas: [55, 60, 64] }, // C
  { bajo: 41, notas: [57, 60, 65] }, // F
  { bajo: 38, notas: [57, 62, 65] }, // Dm
  { bajo: 46, notas: [58, 62, 65] }, // Bb
  { bajo: 43, notas: [55, 59, 62] }, // G (queda abierto y vuelve a empezar)
];

// Melodía heroica original: [nota, pulso donde empieza, duración en pulsos]
const MELODIA = [
  [[67, 0, 1], [72, 1, 2], [76, 3, 1]],
  [[75, 0, 2], [72, 2, 1], [68, 3, 1]],
  [[77, 0, 1.5], [74, 1.5, 0.5], [70, 2, 2]],
  [[72, 0, 1], [76, 1, 1], [79, 2, 2]],
  [[81, 0, 2], [79, 2, 1], [77, 3, 1]],
  [[77, 0, 1.5], [76, 1.5, 0.5], [74, 2, 2]],
  [[74, 0, 1], [77, 1, 1], [74, 2, 1], [70, 3, 1]],
  [[71, 0, 2], [74, 2, 2]],
];

const frecuencia = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

let preferencia = leerPreferencia();
let permitida = false; // true mientras hay sesión iniciada (lo maneja BotonMusica)
let sonando = false;
let bus = null; // volumen de esta reproducción
let temblor = null; // leve vaivén de afinación, como una cinta VHS
let reloj = null; // setInterval del programador
let proximoCompas = 0; // en qué segundo empieza el próximo compás
let numeroCompas = 0;
const oyentes = new Set();

function leerPreferencia() {
  try {
    return localStorage.getItem(CLAVE) !== "off";
  } catch {
    return true;
  }
}

// ---------- Instrumentos ----------

// Cuerdas: dos ondas diente de sierra apenas desafinadas, filtradas y con entrada lenta
function cuerdas(midi, inicio, dur, vol = 0.06) {
  const ctx = contextoAudio();
  const filtro = ctx.createBiquadFilter();
  const env = ctx.createGain();
  filtro.type = "lowpass";
  filtro.frequency.value = 1600;
  env.gain.setValueAtTime(0.0001, inicio);
  env.gain.linearRampToValueAtTime(vol, inicio + 0.25);
  env.gain.setValueAtTime(vol, inicio + dur - 0.2);
  env.gain.linearRampToValueAtTime(0.0001, inicio + dur + 0.4);
  filtro.connect(env).connect(bus);
  [-8, 8].forEach((desafinado) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = frecuencia(midi);
    osc.detune.value = desafinado;
    temblor.connect(osc.detune);
    osc.connect(filtro);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.5);
  });
}

// Bronces: diente de sierra con un filtro que se abre al atacar la nota (el "brillo" de la trompeta)
function bronces(midi, inicio, dur, vol = 0.14) {
  const ctx = contextoAudio();
  const filtro = ctx.createBiquadFilter();
  const env = ctx.createGain();
  filtro.type = "lowpass";
  filtro.Q.value = 2;
  filtro.frequency.setValueAtTime(500, inicio);
  filtro.frequency.linearRampToValueAtTime(2800, inicio + 0.08);
  filtro.frequency.linearRampToValueAtTime(1500, inicio + dur);
  env.gain.setValueAtTime(0.0001, inicio);
  env.gain.linearRampToValueAtTime(vol, inicio + 0.05);
  env.gain.setValueAtTime(vol * 0.8, inicio + dur * 0.8);
  env.gain.linearRampToValueAtTime(0.0001, inicio + dur + 0.15);
  filtro.connect(env).connect(bus);
  [-5, 5].forEach((desafinado) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = frecuencia(midi);
    osc.detune.value = desafinado;
    osc.connect(filtro);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.2);
  });
}

// Bronces graves: la fundamental del acorde, larga y redonda
function tuba(midi, inicio, dur) {
  const ctx = contextoAudio();
  const osc = ctx.createOscillator();
  const filtro = ctx.createBiquadFilter();
  const env = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = frecuencia(midi);
  filtro.type = "lowpass";
  filtro.frequency.value = 400;
  env.gain.setValueAtTime(0.0001, inicio);
  env.gain.linearRampToValueAtTime(0.3, inicio + 0.06);
  env.gain.linearRampToValueAtTime(0.0001, inicio + dur);
  osc.connect(filtro).connect(env).connect(bus);
  osc.start(inicio);
  osc.stop(inicio + dur + 0.02);
}

// Timbal: un tono grave que cae, con un golpe de ruido encima
let ruido = null;
function golpeDeRuido(inicio, { vol, dur, filtro, frec }) {
  const ctx = contextoAudio();
  if (!ruido) {
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const fuente = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const env = ctx.createGain();
  fuente.buffer = ruido;
  f.type = filtro;
  f.frequency.value = frec;
  env.gain.setValueAtTime(vol, inicio);
  env.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
  fuente.connect(f).connect(env).connect(bus);
  fuente.start(inicio, Math.random() * 0.5);
  fuente.stop(inicio + dur + 0.02);
}

function timbal(midi, inicio) {
  const ctx = contextoAudio();
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frecuencia(midi) * 1.15, inicio);
  osc.frequency.exponentialRampToValueAtTime(frecuencia(midi), inicio + 0.08);
  env.gain.setValueAtTime(0.6, inicio);
  env.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.7);
  osc.connect(env).connect(bus);
  osc.start(inicio);
  osc.stop(inicio + 0.72);
  golpeDeRuido(inicio, { vol: 0.25, dur: 0.08, filtro: "lowpass", frec: 600 });
}

// Redoblante de marcha
const redoblante = (inicio, vol = 0.22) => golpeDeRuido(inicio, { vol, dur: 0.12, filtro: "bandpass", frec: 2000 });

// ---------- Composición de cada compás ----------

function programarCompas(n, t) {
  const acorde = ACORDES[n % ACORDES.length];
  const semicorchea = PULSO / 4;

  // Cuerdas: el acorde sostenido todo el compás
  acorde.notas.forEach((m) => cuerdas(m, t, COMPAS));

  // Bronces graves: la fundamental en blancas (dos por compás)
  tuba(acorde.bajo, t, PULSO * 1.8);
  tuba(acorde.bajo, t + PULSO * 2, PULSO * 1.8);

  // Timbales en 1 y 3 (en el 3, una quinta más arriba)
  timbal(acorde.bajo, t);
  timbal(acorde.bajo + 7, t + PULSO * 2);

  // Redoblante de marcha: golpes en 2 y 4 y un redoble cortito que empuja al compás siguiente
  redoblante(t + PULSO, 0.15);
  redoblante(t + PULSO * 3, 0.15);
  [0, 1, 2].forEach((i) => redoblante(t + PULSO * 3 + semicorchea * (i + 1), 0.08 + i * 0.04));

  // Melodía: una vuelta en bronces (fanfarria) y otra en cuerdas, una octava abajo y más suave
  const vuelta = Math.floor(n / ACORDES.length);
  MELODIA[n % MELODIA.length].forEach(([m, pulso, duracion]) => {
    const inicio = t + pulso * PULSO;
    const dur = duracion * PULSO;
    if (vuelta % 2 === 0) bronces(m, inicio, dur * 0.95);
    else cuerdas(m - 12, inicio, dur, 0.1);
  });
}

// Programador: cada 200 ms agenda los compases que están por sonar
function programar() {
  const ctx = contextoAudio();
  while (proximoCompas < ctx.currentTime + 0.6) {
    programarCompas(numeroCompas, proximoCompas);
    proximoCompas += COMPAS;
    numeroCompas++;
  }
}

// ---------- Prender / apagar ----------

function arrancar() {
  const ctx = contextoAudio();
  if (sonando || !permitida || !preferencia || !ctx || ctx.state !== "running" || document.hidden) return;
  sonando = true;
  // Cada reproducción tiene su propio volumen, así lo que quedó agendado de antes no se escucha
  bus = ctx.createGain();
  const tono = ctx.createBiquadFilter(); // filtro: sonido cálido, como de sala de cine
  tono.type = "lowpass";
  tono.frequency.value = 3500;
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(VOLUMEN, ctx.currentTime + 2.5); // entra de a poco
  bus.connect(tono).connect(ctx.destination);
  // Temblor de cinta: la afinación del colchón sube y baja apenas, muy lento
  const lfo = ctx.createOscillator();
  temblor = ctx.createGain();
  lfo.frequency.value = 0.4;
  temblor.gain.value = 6; // cents
  lfo.connect(temblor);
  lfo.start();
  bus.lfo = lfo;
  proximoCompas = ctx.currentTime + 0.1;
  numeroCompas = 0;
  programar();
  reloj = setInterval(programar, 200);
}

function frenar() {
  if (!sonando) return;
  sonando = false;
  clearInterval(reloj);
  const ctx = contextoAudio();
  const viejo = bus;
  viejo.gain.cancelScheduledValues(ctx.currentTime);
  viejo.gain.setValueAtTime(viejo.gain.value, ctx.currentTime);
  viejo.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6); // se va suave
  setTimeout(() => {
    viejo.disconnect();
    viejo.lfo.stop();
  }, 4000);
}

// La primera vez, la música espera al primer clic o tecla
if (typeof window !== "undefined") {
  const intentar = () => setTimeout(arrancar, 50);
  window.addEventListener("pointerdown", intentar, { capture: true });
  window.addEventListener("keydown", intentar, { capture: true });
  // Si se cambia de pestaña, se pausa; al volver, sigue
  document.addEventListener("visibilitychange", () => (document.hidden ? frenar() : arrancar()));
}

// ---------- Lo que usan los componentes ----------

export const musicaActiva = () => preferencia;

export function alternarMusica() {
  preferencia = !preferencia;
  try {
    localStorage.setItem(CLAVE, preferencia ? "on" : "off");
  } catch {
    /* si no se puede guardar, vale solo para esta visita */
  }
  if (preferencia) arrancar();
  else frenar();
  oyentes.forEach((fn) => fn());
}

// Solo hay música con la sesión iniciada
export function permitirMusica(si) {
  permitida = si;
  if (si) arrancar();
  else frenar();
}

export function suscribirMusica(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
