// Menú principal y pantallas de paso (Etapa 3): menú, modalidad, ajustes y avisos de "próximamente".
import { el, conSvg } from "./dom.js";
import { ir } from "./navigation.js";
import { estado } from "./state.js";
import { svg } from "./characters.js";

const icono = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONOS = {
  jugar: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`,
  crear: icono(`<path d="M12 5v14M5 12h14"/>`),
  unirse: icono(`<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>`),
  modos: icono(`<rect x="3" y="7" width="11" height="14" rx="2"/><path d="M8 4h9a3 3 0 0 1 3 3v10"/>`),
  personaje: icono(`<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-6 8-6s7 1 8 6"/>`)
};
const pronto = (titulo, texto) => () => ir("pronto", { titulo, texto });

// Para sumar otra sección al menú basta con agregar una línea aquí.
const SECCIONES = [
  { id: "jugar", titulo: "Jugar", sub: "Elige cómo y a qué jugar", principal: true, abrir: () => ir("modalidad") },
  { id: "crear", titulo: "Crear partida", sub: "Arma una sala y comparte el código", pronto: true, abrir: pronto("Crear partida", "Aquí armarás tu sala y compartirás el código con tus amigos. Está en camino.") },
  { id: "unirse", titulo: "Unirse a una partida", sub: "Entra con el código de una sala", pronto: true, abrir: pronto("Unirse a una partida", "Aquí escribirás el código de la sala para entrar con tus amigos. Está en camino.") },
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
  SECCIONES.forEach((s, i) => {
    const b = el("button", { type: "button", class: "tile" + (s.principal ? " principal" : ""), style: `--i:${i}` });
    b.innerHTML = `<span class="ico">${ICONOS[s.id]}</span>`;
    b.append(el("span", { class: "txt" }, el("strong", {}, s.titulo), el("small", {}, s.sub)));
    if (s.pronto) b.append(el("span", { class: "chip pronto" }, "Próximamente"));
    b.addEventListener("click", s.abrir);
    lista.append(b);
  });
  const ajustes = el("button", { type: "button", class: "enlace" }, "Ajustes");
  ajustes.addEventListener("click", () => ir("ajustes"));
  app.append(el("section", { class: "tarjeta" },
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
    b.addEventListener("click", () => { estado.modalidad = id; ir("catalogo", { modalidad: id }); });
    return b;
  };
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "¿Cómo van a jugar?"),
    opcion("online", "En línea", "Cada quien juega desde su propio celular. Se comparte un código de sala.", "#4CC9F0"),
    opcion("local", "Un solo celular", "Todos reunidos, pasándose el celular. Nadie más tiene que conectarse.", "#FF9F1C")));
}

export function pintarPronto(app, { titulo = "Próximamente", texto = "Esta parte está en camino." } = {}) {
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("span", { class: "chip pronto" }, "Próximamente"),
    el("h1", {}, titulo),
    el("p", {}, texto),
    (() => { const b = el("button", { type: "button", class: "btn play" }, "Volver al menú"); b.addEventListener("click", () => ir("menu")); return b; })()));
}

export function pintarAjustes(app) {
  const zona = el("div", { class: "zona-conexion" });
  const probar = el("button", { type: "button", class: "btn sec" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () => import("./connection-status.js").then(m => m.probarConexion(zona)));
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "Ajustes"),
    el("p", {}, "Prueba si la app puede conectarse a Firebase, que se usa para jugar en línea."),
    probar, zona));
}
