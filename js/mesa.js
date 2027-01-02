import { eventoMesa } from "./eventos-mesa.js?v=20.5.0";
import { barajar, elegirOrden } from "./content-manager.js?v=20.5.0";
export const azar = (n) => Math.floor(Math.random() * n);
export const limpia = (t) =>
  t
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Reservar solo lo que puede salir en una vuelta. Así el ritmo se ajusta a
// la duración real y la sala no transporta decenas de cartas que no usará.
function prepararMazo(juego, items, n) {
  if (juego === "paranoia") return elegirOrden(items, n);
  if (juego === "cuanto-me-conoces") {
    // Las variantes se eligen después. Cada una alterna sus propios temas
    // y ¿De quién es? admite un cambio de consigna por persona.
    const preguntas = elegirOrden(items.filter(c => c.type === "personal"), n);
    if (n < 3) return preguntas;
    return preguntas.concat(elegirOrden(items.filter(c => c.type === "consigna"), 2 * n));
  }
  return elegirOrden(items, items.length);
}
export function crear(modo, names, items, online, opciones = {}) {
  if (names.length < modo.min || names.length > modo.max)
    throw Error("Se necesitan " + modo.guia.jugadores + " jugadores.");
  if (!items.length && !modo.sinMazo) throw Error("No hay cartas disponibles");
  return {
    names,
    ...(opciones.eventos ? { eventos: opciones.eventos } : {}),
    online,
    ...(online && modo.id === "dibuja-y-adivina" && opciones.escrito !== false ? { escrito:true } : {}),
    i: 0,
    phase: "inicio",
    ...(modo.id === "bomba-de-palabras" && opciones.consignas === false ? { consignas: false } : {}),
    ...(modo.id === "cuanto-me-conoces" && names.length >= 3 && items.some(i => i.type === "consigna")
      ? { orden: barajar(names.map((_, i) => i)) } : {}),
    rev: 0,
    deck: prepararMazo(modo.id, items, names.length),
    pos: 0,
  };
}
export function pantalla(j, s, yo = s.i) {
  const v = j.vista(s);
  const actor = yo === s.i;
  const visible = actor || !v.privado;
  return {
    rev: s.rev,
    turn: v.ocultarTurno ? null : s.i,
    name: v.ocultarTurno ? "Respuesta anónima" : s.names[s.i],
    fin: s.phase === "fin",
    ...(s.online && s.deck?.[0]?.intensity===3 ? {adultos:true} : {}),
    ...(s.phase==="fin" && s.inicioPartida ? {inicioPartida:s.inicioPartida} : {}),
    title: visible ? v.title : v.ocultarTurno ? "¿De quién es?" : v.tituloPublico ?? "Turno privado",
    note: visible ? v.note : v.publico,
    buttons: actor ? v.buttons : [],
    campo: actor ? v.campo : null,
    privado: !!v.privado,
    clock: v.clock,
    duracion: v.duracion, trazos: v.trazos, pistas: v.pistas, galeria: v.galeria,
    escena: visible ? v.escena : undefined,
    participantes:s.phase==="fin" && !v.panel ? s.names : undefined,
    chat: v.chat, reparto: v.reparto,
    dinamica: v.dinamica,
    efecto: v.efecto,
    letra: v.letra,
    ...(actor && v.sobre != null ? { sobre:v.sobre, protagonista:s.names[v.sobre] } : {}),
    ronda:v.ronda, sigue:v.sigue, momentos:v.momentos,
    ...(s.evento ? { evento: s.evento, nivelEvento: s.deck[0].intensity } : {}),
    panel: v.panel ? { ...v.panel, nombres: s.names } : undefined,
    prohibidas: actor ? v.prohibidas : undefined,
    fase: s.phase,
    actor,
  };
}
// El historial refleja las cartas ofrecidas, sin guardar texto escrito por el grupo.
export function cartasMostradas(j, antes, s) {
  if (s.phase === "fin") return [];
  if (j.ofrecidas) return j.ofrecidas(antes,s);
  return !antes.rev || antes.pos !== s.pos ? [s.deck[s.pos % s.deck.length]] : [];
}
function copiarTurno(s) {
  // Las cartas y la lista de participantes son constantes en una partida.
  const { deck, names, ids, galeria, ...dinamico } = s;
  const next = { ...structuredClone(dinamico), deck, names };
  if (ids) next.ids = ids;
  // Cada cuadro terminado es inmutable. Solo cambia la lista al cerrar un turno.
  if (galeria) next.galeria = galeria.slice();
  return next;
}

// Solo el anfitrión invoca esta ruta. Un pedido de cliente no puede saltar turnos.
export function suplir(j,s,uid,ahora) {
  const anfitrion=s.ids.indexOf(uid);
  if (!j.ausencia || anfitrion<0 || anfitrion===s.i || s.end || s.phase==="fin") return;
  const next=copiarTurno(s);
  j.ausencia(next,anfitrion,ahora);
  next.rev++;
  return next;
}
export function mover(j, s, yo, rev, a, t = "", now = Date.now()) {
  if (yo !== s.i || rev !== s.rev || s.phase === "fin") return;
  const next=copiarTurno(s);
  if (s.end && now >= s.end) j.tiempo(next);
  else {
    if (!Number.isInteger(a) || typeof t !== "string") return;
    const v = j.vista(s);
    if (!v.buttons?.[a]) return;
    if (!a && v.campo && (t.length > 80 || (!v.textoLibre && !limpia(t))))
      return "Escribe una respuesta válida.";
    const error = j.actuar(next, a, t.trim(), now);
    if (error) return error;
  }
  eventoMesa(s,next,now);
  next.rev++;
  return next;
}
