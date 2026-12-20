// Solo el motor local o anfitrión detecta condiciones. Se publica el ID, nunca
// el historial de predicciones, el reparto de roles ni la carta en curso.
import { muestra, cargarEventos } from "./dinamica.js?v=19.1.0";

export async function prepararEventos(modo) {
  const catalogo = await cargarEventos();
  const tasas = Object.fromEntries(Object.entries(catalogo)
    .filter(([,e]) => e.juego === modo.id).map(([k,e]) => [k,e.probabilidad]));
  return { tasas, semilla: Math.random(), vistos: [], ultima: -3, ronda: 0 };
}

function impostor(s) {
  if (s.tie && s.pool?.length > 1 && s.spies.length < s.names.length) return "jurado";
  if (!s.votes || s.spies.length === s.names.length || s.pool?.length !== 1) return;
  const malo = i => s.spies.includes(i);
  const acusado = s.pool[0];
  if (s.votes.filter(v => v === acusado).length === s.names.length - 1)
    return malo(acusado) ? "solo" : "judas";
  if (malo(acusado)) return;
  if (s.votes.some((v,i) => !malo(i) && !malo(v) && s.votes[v] === i)) return "involuntarios";
  if (!s.votes.some(malo)) return "manipula";
}

function conoces(s, e) {
  if (s.pass) return;
  const p = s.protagonista;
  e.rachas ??= s.names.map(() => 0);
  e.fallos ??= [];
  const fallos = [];
  for (const [i,nombre] of s.names.entries()) {
    if (i === p) continue;
    if (s.hits.includes(nombre)) e.rachas[i]++;
    else { e.rachas[i] = 0; fallos.push(i); }
  }
  e.fallos[p] = fallos;
  if (e.rachas.includes(5)) return "confianza";
  if (s.names.length >= 3 && s.hits.length === s.names.length-1) return "manual";
  if (!s.hits.length) return "utileria";
  if (fallos.some(i => e.fallos[i]?.includes(p))) return "recuerdos";
  if (s.names.length >= 4 && fallos.length === 1) return "infiltrado";
}

function tabu(antes, s, e, ahora) {
  const equipo = antes.round % 2;
  if (s.phase === "describe") {
    if (antes.phase === "listo") {
      e.anuladas = 0;
      e.inicial = s.points[equipo];
      e.milagro = false;
    } else if (s.pos !== antes.pos) {
      if (s.accion === "anular") e.anuladas++;
      if (s.accion === "acierto" && s.end - ahora <= 1000) e.milagro = true;
    }
    return;
  }
  if (s.phase === "fin" && e.inicial < s.points[1-equipo] && s.points[equipo] > s.points[1-equipo]) return "remonta";
  if (e.milagro) return "milagro";
  if (e.anuladas === 0 && s.points[equipo]-e.inicial >= 4) return "locutor";
  if (e.anuladas >= 3) return "lengua";
  if (e.inicial === s.points[equipo]) return "cero";
}

export function eventoMesa(antes, s, ahora) {
  const e = s.eventos;
  if (!e) return;
  delete s.evento;
  let id;
  if (antes.phase === "listo" && s.phase === "actuar") {
    e.inicial = s.points[s.teams ? s.round%2 : s.i];
    return;
  }
  if (antes.phase === "actuar" && s.phase !== "actuar") {
    if (antes.racha >= 3) id = "oscar";
    else if (e.inicial === antes.points[antes.teams ? antes.round%2 : antes.i]) id = "doblaje";
  } else if (antes.phase === "dibujar" && s.phase === "cuadro") {
    if (s.premio && s.trazos.length >= 1 && s.trazos.length <= 2) id = "museo";
    else if (!s.premio && s.trazos.length >= 3) id = "peritaje";
  } else if (antes.phase === "preguntar" && s.phase === "identidad") {
    if (s.points[s.i] > antes.points[s.i] && antes.end-ahora >= 50000) id = "relampago";
    else if (ahora >= antes.end) id = "fantasma";
  } else if (antes.phase === "prepara" && s.phase === "bomba") {
    e.inicioPases = s.pases || 0;
    return;
  } else if (antes.phase === "bomba" && s.phase !== "bomba") {
    e.aguante ??= s.names.map(() => 0);
    e.aguante = s.lives.map((v,i) => v === 1 && i !== s.afectado ? e.aguante[i]+1 : 0);
    if (antes.afectado === s.afectado) id = "destino";
    else if (!s.lives[s.afectado] && s.consignas !== false) id = "rescate";
    else if (e.aguante.includes(3)) id = "sobrevive";
    else if (s.consignas !== false && e.inicioPases === (s.pases || 0)) id = "estatua";
    else if (s.lives[s.afectado] === 1) id = "testamento";
  } else if (antes.phase === "describe" || s.phase === "describe") {
    id = tabu(antes,s,e,ahora);
    if (s.phase === "describe") return;
  } else if (s.phase === "revela") id = conoces(s,e);
  else if (s.phase === "fin" && s.spies) id = impostor(s);
  else return;
  e.ronda++;
  if (!id || e.ronda - e.ultima < 3 || e.vistos.includes(id)) return;
  if (muestra(e.semilla + "/" + e.ronda + "/" + id) < e.tasas[id]/100) {
    e.vistos.push(id);
    e.ultima = e.ronda;
    s.evento = id;
    if (id === "rescate") {
      s.relevo = s.i;
      s.i = s.afectado;
      s.phase = "rescate";
    }
  }
}
