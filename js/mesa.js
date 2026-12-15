import { elegirOrden } from "./content-manager.js?v=15.0.0";
export const azar = (n) => Math.floor(Math.random() * n);
export const limpia = (t) =>
  t
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function crear(modo, names, items, online) {
  if (names.length < modo.min || names.length > modo.max)
    throw Error("Se necesitan " + modo.guia.jugadores + " jugadores.");
  if (!items.length) throw Error("No hay cartas disponibles");
  return {
    names,
    online,
    i: 0,
    phase: "inicio",
    rev: 0,
    deck: elegirOrden(items, items.length),
    pos: 0,
  };
}
export function pantalla(j, s, yo = s.i) {
  const v = j.vista(s);
  const actor = yo === s.i;
  const visible = actor || !v.privado;
  return {
    rev: s.rev,
    turn: s.i,
    name: s.names[s.i],
    fin: s.phase === "fin",
    title: visible ? v.title : "Turno privado",
    note: visible ? v.note : v.publico,
    buttons: actor ? v.buttons : [],
    campo: actor ? v.campo : null,
    privado: !!v.privado,
    clock: v.clock,
    panel: v.panel ? { ...v.panel, nombres: s.names } : undefined,
    prohibidas: actor ? v.prohibidas : undefined,
    fase: s.phase,
    actor,
  };
}
export function mover(j, s, yo, rev, a, t = "", now = Date.now()) {
  if (yo !== s.i || rev !== s.rev || s.phase === "fin") return;
  // Las cartas y la lista de participantes son constantes en una partida.
  const { deck, names, ids, ...dinamico } = s;
  const next = { ...structuredClone(dinamico), deck, names };
  if (ids) next.ids = ids;
  if (s.end && now >= s.end) j.tiempo(next);
  else {
    if (!Number.isInteger(a) || typeof t !== "string") return;
    const v = j.vista(s);
    if (!v.buttons?.[a]) return;
    if (!a && v.campo && (!limpia(t) || t.length > 80))
      return "Escribe una respuesta válida.";
    const error = j.actuar(next, a, t.trim(), now);
    if (error) return error;
  }
  next.rev++;
  return next;
}
