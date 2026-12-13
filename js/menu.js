// Menú principal y pantallas de paso (Etapa 3): menú, modalidad, ajustes y avisos de "próximamente".
import { el, conSvg } from "./dom.js?v=12.3.0";
import { ir } from "./navigation.js?v=12.3.0";
import { estado, salaGuardada } from "./state.js?v=12.3.0";
import { svg, catalogo } from "./characters.js?v=12.3.0";

// Iconos ligeros y elementos compartidos por las dos pantallas Club.
const ICONS = { ...{
play:'<path d="M7 3.5a1 1 0 0 1 1.5-.9l13 8.5a1 1 0 0 1 0 1.8l-13 8.5a1 1 0 0 1-1.5-.9z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
enter:'<path d="M15 4h5v16h-5M3 12h12m-4-4 4 4-4 4"/>',
right:'<path d="m9 6 6 6-6 6"/>',
shirt:'<path d="m8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
cards:'<rect x="4" y="7" width="12" height="14" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v11M8 12h4m-2-2v4"/>',
phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 18h4"/>',
'sound-off':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
'sound-on':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 3-2 3v2l2 3-2 3-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-3 2-3v-2L2 8l2-3 3 1 2-1z"/>'}, ...{
dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/>',
check:'<path d="m5 12 5 5L20 7"/>',
star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
body:'<circle cx="12" cy="6" r="3"/><path d="M4 20c0-5 3-8 8-8s8 3 8 8"/>',
palette:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4 2 2 0 0 1 0-4h3a5 5 0 0 0 5-5c0-3-4-5-9-5z"/><circle cx="7" cy="10" r="1"/><circle cx="11" cy="6" r="1"/><circle cx="16" cy="7" r="1"/>',
hat:'<path d="M5 16h14l-3-11H8zM2 16h20v3H2z"/>',
face:'<circle cx="12" cy="12" r="9"/><path d="M8 10h.01M16 10h.01M8 15q4 4 8 0"/>',
gift:'<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-9 0-7-8-3-5 2 1 3 5 3 5zm0 0c9 0 7-8 3-5-2 1-3 5-3 5z"/>'
} };
export const icon = (nombre, clase = "ico") => conSvg("span", { class: clase === "ico" ? "club-icon" : clase, "aria-hidden": "true" }, `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[nombre]}</svg>`);
export function club(app, contexto, shellClass) {
  app.classList.add("club-active");
  contexto?.alSalir(() => app.classList.remove("club-active"));
  const shell = el("div", { class: shellClass });
  app.append(el("div", { class: "fp-club" }, shell));
  return shell;
}
export function accion({ titulo, sub, ico, clase = "", flecha = false, abrir, id }) {
  const b = el("button", { type: "button", class: "arc " + clase, "data-action": id },
    el("span", { class: "badge-icon" }, icon(ico)),
    el("span", { class: "action-copy" }, el("strong", {}, titulo), el("small", {}, sub)),
    ...(flecha ? [icon("right", "arrow")] : []));
  b.addEventListener("click", abrir);
  return b;
}

function botonVolver(destino, datos) {
  const b = el("button", { type: "button", class: "volver" }, "← Volver");
  b.addEventListener("click", () => ir(destino, datos));
  return b;
}

export function pintarMenu(app, datos = {}, contexto) {
  const perfil = estado.perfil;
  if (!perfil) { ir("perfil"); return; }
  const shell = club(app, contexto, "shell");
  const editar = () => ir("perfil", { volver: true });
  const boton = (clase, label, ico, abrir, ...hijos) => {
    const b = el("button", { type: "button", class: clase, "aria-label": label }, icon(ico), ...hijos);
    b.addEventListener("click", abrir);
    return b;
  };
  const jugador = el("button", { type: "button", class: "profile", "aria-label": "Editar mi personaje" },
    conSvg("span", { class: "portrait" }, svg(perfil.personaje, "Tu personaje")),
    el("span", { class: "profile-copy" }, el("small", {}, "Tu personaje"), el("strong", {}, perfil.nombre)), icon("right"));
  jugador.addEventListener("click", editar);
  const sonido = el("button", { type: "button", class: "icon-btn" });
  function pintarSonido() {
    const activo = !!window.fiestaSound?.enabled();
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"));
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.setAttribute("aria-label", activo ? "Desactivar sonido" : "Activar sonido");
  }
  sonido.addEventListener("click", () => { window.fiestaSound?.toggle(); pintarSonido(); });
  pintarSonido();
  const presets = catalogo().listos;
  const companero = (id, fallback) => (presets.find(x => x.sel.cuerpo === id) || presets[fallback] || presets[0]).sel;
  const estrellas = ["✷", "✦", "✧", "✦"].map((s, i) => el("span", { class: "star s" + (i + 1), "aria-hidden": "true" }, s));
  const cast = el("div", { class: "cast", "aria-hidden": "true" },
    el("div", { class: "platform" }),
    conSvg("div", { class: "actor" }, svg(companero("zorra", 0))),
    conSvg("div", { class: "actor lead" }, svg(perfil.personaje)),
    conSvg("div", { class: "actor" }, svg(companero("venado", 1))));
  const stage = el("section", { class: "stage", "aria-label": "Fiesta Party" },
    ...estrellas, el("img", { class: "logo", src: "assets/logo-club.svg?v=12.3.0", alt: "Fiesta Party" }),
    el("p", { class: "kicker" }, "La fiesta empieza aquí"), cast);
  const control = el("section", { class: "control", "aria-label": "Menú principal" },
    el("div", { class: "intro" }, el("div", {}, el("h1", {}, `¡Qué tal, ${perfil.nombre}!`),
      el("p", {}, "Elige cómo quieres empezar.")), el("span", { class: "live-dot" }, "Listo para jugar")));
  if (!estado.guardadoOk) control.append(el("p", { class: "club-storage-warning", role: "alert" },
    "Tu navegador no deja guardar datos (modo privado o bloqueado): tendrás que elegir tu personaje de nuevo la próxima vez."));
  const sala = salaGuardada();
  if (sala) control.append(boton("return-room", `Volver a tu sala ${sala}`, "enter",
    () => ir("unirse", { codigo: sala, auto: true }, { sinHistorial: true }), `Volver a tu sala · ${sala}`));
  const local = el("button", { type: "button", class: "local", "data-action": "local" },
    el("span", { class: "local-icon" }, icon("phone")),
    el("span", {}, el("b", {}, "¿Un solo celular?"), el("small", {}, "Jueguen juntos sin conectarse.")), icon("right", "arrow"));
  local.addEventListener("click", () => { estado.modalidad = "local"; ir("local-jugadores"); });
  control.append(
    accion({ id:"play", titulo:"¡A JUGAR!", sub:"Elige cómo y a qué jugar", ico:"play", clase:"play", flecha:true, abrir:() => ir("modalidad") }),
    el("div", { class:"quick" },
      accion({ id:"create", titulo:"CREAR SALA", sub:"Invita a tu pandilla", ico:"plus", clase:"cyan", abrir:() => ir("sala-nueva") }),
      accion({ id:"join", titulo:"UNIRME", sub:"Tengo un código", ico:"enter", clase:"pink", abrir:() => ir("unirse") })),
    el("div", { class:"utility" },
      boton("", "Mi personaje", "shirt", editar, "Mi personaje"),
      boton("", "Modos de juego", "cards", () => ir("catalogo", { consulta: true }), "Modos de juego")), local);
  shell.append(
    el("header", { class:"topbar" }, jugador, el("div", { class:"spacer" }), sonido, boton("icon-btn", "Ajustes", "settings", () => ir("ajustes"))),
    el("div", { class:"main-grid" }, stage, control),
    el("footer", { class:"footer" }, el("span", {}, "Fiesta Party · Menú Club"), el("span", {}, "v11.7")));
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
  probar.addEventListener("click", () => import("./connection-status.js?v=12.3.0").then(m => m.probarConexion(zona)));
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "Ajustes"),
    el("p", {}, "Prueba si la app puede conectarse a Firebase, que se usa para jugar en línea."),
    sonido, probar, zona));
}
