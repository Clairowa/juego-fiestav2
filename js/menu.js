// Menú principal y pantallas de paso (Etapa 3): menú, modalidad, ajustes y avisos de "próximamente".
import { el, conSvg } from "./dom.js?v=11.6.1";
import { ir } from "./navigation.js?v=11.6.1";
import { estado, salaGuardada } from "./state.js?v=11.6.1";
import { svg } from "./characters.js?v=11.6.1";

const icono = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONOS = {
  jugar: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`,
  sala: icono(`<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>`),
  crear: icono(`<path d="M12 5v14M5 12h14"/>`),
  unirse: icono(`<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>`),
  modos: icono(`<rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 4h9a3 3 0 0 1 3 3v10"/>`),
  personaje: icono(`<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-6 8-6s7 1 8 6"/>`)
};
// Para sumar otra sección al menú basta con agregar una línea aquí.
const SECCIONES = [
  { id: "jugar", titulo: "Jugar", sub: "Elige cómo y a qué jugar", principal: true, abrir: () => ir("modalidad") },
  { id: "crear", titulo: "Crear partida", sub: "Arma una sala y comparte el código", abrir: () => ir("sala-nueva") },
  { id: "unirse", titulo: "Unirse a una partida", sub: "Entra con el código de una sala", abrir: () => ir("unirse") },
  { id: "modos", titulo: "Modos de juego", sub: "Mira todos los juegos", abrir: () => ir("catalogo", { consulta: true }) },
  { id: "personaje", titulo: "Mi personaje", sub: "Cambia tu nombre o tus piezas", abrir: () => ir("perfil", { volver: true }) }
];

function botonVolver(destino, datos) {
  const b = el("button", { type: "button", class: "volver" }, "← Volver");
  b.addEventListener("click", () => ir(destino, datos));
  return b;
}

export function pintarMenu(app) {
  const perfil = estado.perfil;
  if (!perfil) { ir("perfil"); return; }
  const lista = el("div", { class: "tiles" });
  const sala = salaGuardada();
  const secciones = sala ? [{ id: "sala", titulo: `Volver a tu sala ${sala}`, sub: "Sigues en una sala abierta", principal: true, abrir: () => ir("unirse", { codigo: sala, auto: true }, { sinHistorial: true }) }, ...SECCIONES.map(x => ({ ...x, principal: false }))] : SECCIONES;
  secciones.forEach((s, i) => {
    const b = el("button", { type: "button", class: "tile" + (s.principal ? " principal" : ""), style: `--i:${i}`, "data-tile": s.id });
    b.innerHTML = `<span class="ico">${ICONOS[s.id]}</span>`;
    b.append(el("span", { class: "txt" }, el("strong", {}, s.titulo), el("small", {}, s.sub)));
    b.addEventListener("click", s.abrir);
    lista.append(b);
  });
  const ajustes = el("button", { type: "button", class: "enlace" }, "Ajustes");
  ajustes.addEventListener("click", () => ir("ajustes"));
  app.append(el("section", { class: "tarjeta pocket-menu" },
    el("img", { class: "fiesta-logo", src: "assets/logo.webp", alt: "Fiesta Party" }),
    conSvg("div", { class: "avatar-menu" }, svg(perfil.personaje, "Tu personaje")),
    el("h1", {}, `¡Hola, ${perfil.nombre}!`),
    el("p", {}, "¿Qué hacemos hoy?"),
    estado.guardadoOk ? "" : el("p", { class: "aviso", role: "alert" }, "Tu navegador no deja guardar datos (modo privado o bloqueado): tendrás que elegir tu personaje de nuevo la próxima vez."),
    lista, ajustes));
}

export function pintarModalidad(app) {
  const opcion = (id, titulo, texto, color) => {
    const b = el("button", { type: "button", class: "modalidad", style: `--m:${color}` },
      el("strong", {}, titulo), el("span", {}, texto));
    b.addEventListener("click", () => { estado.modalidad = id; if (id === "local") ir("local-jugadores"); else ir("catalogo", { modalidad: id }); });
    return b;
  };
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "¿Cómo van a jugar?"),
    opcion("online", "En línea", "Cada quien juega desde su propio celular. Se comparte un código de sala.", "#4CC9F0"),
    opcion("local", "Un solo celular", "Todos reunidos, pasándose el celular. Nadie más tiene que conectarse.", "#FF9F1C")));
}

export function pintarPronto(app, { titulo = "Próximamente", texto = "Esta parte está en camino.", sinChip = false, volverA = "menu", datosVolver = {} } = {}) {
  const volver = el("button", { type: "button", class: "btn play" }, volverA === "menu" ? "Volver al menú" : "Volver");
  volver.addEventListener("click", () => ir(volverA, datosVolver));
  app.append(el("section", { class: "tarjeta" },
    botonVolver(volverA, datosVolver),
    sinChip ? "" : el("span", { class: "chip pronto" }, "Próximamente"),
    el("h1", {}, titulo), el("p", {}, texto), volver));
}

export function pintarAjustes(app) {
  const zona = el("div", { class: "zona-conexion" });
  const sonido = el("button", {type:"button", class:"btn sec"}, window.fiestaSound?.enabled() ? "Sonido: activado" : "Sonido: desactivado");
  sonido.addEventListener("click", () => { window.fiestaSound?.toggle(); sonido.textContent = window.fiestaSound?.enabled() ? "Sonido: activado" : "Sonido: desactivado"; });
  const probar = el("button", { type: "button", class: "btn sec" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () => import("./connection-status.js?v=11.6.1").then(m => m.probarConexion(zona)));
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "Ajustes"),
    el("p", {}, "Prueba si la app puede conectarse a Firebase, que se usa para jugar en línea."),
    sonido, probar, zona));
}
