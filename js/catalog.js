// Catálogo de modos de juego (Etapa 3). Lee data/games.json: agregar un modo es agregar una entrada ahí,
// su archivo en games/ y su contenido en data/content/. Este archivo y el menú no se tocan.
import { el, conSvg } from "./dom.js?v=13.0.0";
import { ir, regresar } from "./navigation.js?v=13.0.0";
import { estado } from "./state.js?v=13.0.0";

const ESTADOS = { disponible: "Disponible", proximamente: "Próximamente" };
const MODALIDADES = { online: "En línea", local: "Un solo celular" };
let modos = null;

export async function cargarModos() {
  if (modos) return modos;
  let json;
  try {
    const r = await fetch("data/games.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    json = await r.json();
  } catch (err) {
    throw new Error(`No se pudo leer data/games.json (${err.message}).`);
  }
  const fallos = validar(json);
  if (fallos.length) throw new Error(`data/games.json tiene errores: ${fallos.slice(0, 4).join(" · ")}${fallos.length > 4 ? ` · (y ${fallos.length - 4} más)` : ""}`);
  modos = json.modos;
  return modos;
}

export function validar(json) {
  if (!json || !Array.isArray(json.modos) || !json.modos.length) return ["falta la lista 'modos' o está vacía"];
  const fallos = [], vistos = new Set();
  json.modos.forEach((m, i) => {
    const quien = m && m.id ? `modo "${m.id}"` : `modo n.º ${i + 1}`;
    if (!m || typeof m !== "object") { fallos.push(`${quien}: no es un objeto`); return; }
    if (typeof m.id !== "string" || !/^[a-z0-9-]+$/.test(m.id)) fallos.push(`${quien}: 'id' debe ser texto con letras minúsculas, números y guiones`);
    else if (vistos.has(m.id)) fallos.push(`${quien}: 'id' repetido`); else vistos.add(m.id);
    for (const c of ["nombre", "descripcion"]) if (typeof m[c] !== "string" || !m[c].trim()) fallos.push(`${quien}: falta '${c}'`);
    if (!ESTADOS[m.estado]) fallos.push(`${quien}: 'estado' debe ser "disponible" o "proximamente" (tiene ${JSON.stringify(m.estado)})`);
    if (!Array.isArray(m.modalidades) || !m.modalidades.length || m.modalidades.some(x => !MODALIDADES[x])) fallos.push(`${quien}: 'modalidades' debe usar "online" y/o "local"`);
    if (typeof m.modulo !== "string" || !/^games\/[a-z0-9-]+\.js$/.test(m.modulo)) fallos.push(`${quien}: 'modulo' debe verse como "games/mi-modo.js"`);
    if (m.estilo !== undefined && !["grupal", "turnos"].includes(m.estilo)) fallos.push(`${quien}: 'estilo' debe ser "grupal" o "turnos"`);
    if (m.contenido !== undefined && !(Array.isArray(m.contenido) && m.contenido.every(f => typeof f === "string" && /^[a-z0-9-]+\.json$/.test(f)))) fallos.push(`${quien}: 'contenido' debe ser una lista de archivos .json`);
    if (typeof m.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(m.color)) fallos.push(`${quien}: 'color' debe ser un color como "#FF5DA2"`);
    if (typeof m.ilustracion !== "string" || !m.ilustracion.trim().startsWith("<svg")) fallos.push(`${quien}: 'ilustracion' debe ser un SVG`);
  });
  return fallos;
}

// datos: { modalidad: "online" | "local" } para elegir un modo, o { consulta: true } para solo mirarlos.
export async function pintarCatalogo(app, datos = {}, contexto = { vigente: () => true }) {
  const consulta = !!datos.consulta, modalidad = datos.modalidad || estado.modalidad;
  const volver = el("button", { type: "button", class: "volver" }, "← Volver");
  volver.addEventListener("click", () => regresar(consulta ? "menu" : modalidad === "local" ? "local-jugadores" : "modalidad"));
  const caja = el("section", { class: "tarjeta ancho" }, volver);
  app.append(caja);

  let lista;
  try { lista = await cargarModos(); }
  catch (err) {
    console.error("[Fiesta Party] Catálogo:", err);
    caja.append(el("h1", {}, "No se pudieron cargar los modos"), el("p", { role: "alert" }, err.message));
    return;
  }

  if (!contexto.vigente()) return;
  if (!consulta && modalidad === "local" && !(estado.local && estado.local.jugadores.length >= 2)) { // sin jugadores no hay partida
    const ir1 = el("button", { type: "button", class: "btn play" }, "Agregar jugadores");
    ir1.addEventListener("click", () => regresar("local-jugadores"));
    caja.append(el("h1", {}, "Faltan los jugadores"), el("p", {}, "Primero dinos quiénes juegan."), ir1);
    return;
  }
  caja.append(el("h1", {}, consulta ? "Modos de juego" : "Elige un modo"));
  if (!consulta) caja.append(el("p", {}, "Se juega: ", el("strong", {}, MODALIDADES[modalidad] || "—")));
  if (!consulta && modalidad === "local") {
    const cambiar = el("button", { type: "button", class: "enlace" }, "Cambiar jugadores");
    cambiar.addEventListener("click", () => regresar("local-jugadores"));
    caja.append(el("p", { class: "resumen-jugadores" }, "Juegan: ", el("strong", {}, estado.local.jugadores.map(j => j.nombre).join(", "))), cambiar);
  }
  const rejilla = el("div", { class: "catalogo" });
  lista.forEach((m, i) => rejilla.append(tarjetaModo(m, i, { consulta, modalidad })));
  caja.append(rejilla);
}

function tarjetaModo(m, i, { consulta, modalidad }) {
  const soportado = consulta || m.modalidades.includes(modalidad);
  const disponible = m.estado === "disponible" && soportado;
  const carta = el("article", { class: "modo", style: `--m:${m.color};--i:${i}` });
  carta.append(conSvg("div", { class: "ilus" }, m.ilustracion));
  if (!consulta) {
    const label = disponible ? "Jugar" : soportado ? "Próximamente" : "Solo en línea";
    const action = el("button", { type: "button", class: "btn " + (disponible ? "play" : "sec"),
      "aria-label": label + " " + m.nombre }, disponible ? "›" : "…");
    action.disabled = !disponible;
    if (disponible) action.addEventListener("click", () => elegirModo(m, modalidad));
    carta.append(el("div", { class: "game-title" }, el("h2", {}, m.nombre),
      el("small", {}, m.guia.jugadores + " jugadores · " + label)), action);
    return carta;
  }
  carta.append(
    el("h2", {}, m.nombre),
    el("p", {}, m.descripcion),
    el("div", { class: "etiquetas" },
      el("span", { class: "chip " + (m.estado === "disponible" ? "ok" : "pronto") }, ESTADOS[m.estado]),
      ...m.modalidades.map(x => el("span", { class: "chip suave" }, MODALIDADES[x]))));
  return carta;
}

// En línea: se crea la sala con ese modo ya elegido. Un solo celular: empieza la partida con los jugadores ya registrados.
function elegirModo(m, modalidad) {
  if (modalidad === "online") { ir("sala-nueva", { juego: m.id }); return; }
  if (m.estilo === "turnos" && !m.contenido?.length) ir("local-partida", { modo: m.id }); // se juega por turnos
  else ir("partida-ajustes", { modo: m.id }); // se juega entre todos: elegir rondas y empezar
}
