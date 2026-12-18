import {frame,button,face} from "./studio.js?v=16.1.1";
import {cast,encode} from "./portrait.js?v=16.1.1";
// Menú principal y pantallas de paso (Etapa 3): menú, modalidad, ajustes y avisos de "próximamente".
import { el, conSvg } from "./dom.js?v=16.1.1";
import { ir, regresar } from "./navigation.js?v=16.1.1";
import { estado, salaGuardada } from "./state.js?v=16.1.1";

const ICONS = {
  sol:'<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  luna:'<path stroke-linejoin="round" d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
  'sound-off':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
  'sound-on':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 3-2 3v2l2 3-2 3-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-3 2-3v-2L2 8l2-3 3 1 2-1z"/>'
};
const icon = nombre => conSvg("span", { class: "club-icon", "aria-hidden": "true" }, `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[nombre]}</svg>`);

function botonVolver(destino, datos) {
  const b = el("button", { type: "button", class: "volver" }, "← Volver");
  b.addEventListener("click", () => regresar(destino, datos));
  return b;
}

export function controlesRapidos(contexto) {
  const esNoche = () => document.documentElement.dataset.theme === "dark";
  const tema = button("", () => window.fiestaTema.elegir(esNoche() ? "light" : "dark"), "icon-btn");
  function pintarTema() {
    tema.replaceChildren(icon(esNoche() ? "sol" : "luna"));
    tema.title = esNoche() ? "Cambiar a Día" : "Cambiar a Noche";
    tema.ariaLabel = tema.title;
  }
  pintarTema();
  // En Automático el sistema puede cambiar el tema mientras el menú está abierto.
  const cambiosTema = new MutationObserver(pintarTema);
  cambiosTema.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  contexto.alSalir(() => cambiosTema.disconnect());

  const sonido = el("button", { type: "button", class: "icon-btn" });
  function pintarSonido() {
    const activo = !!window.fiestaSound?.enabled();
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"));
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.setAttribute("aria-label", activo ? "Desactivar sonido" : "Activar sonido");
  }
  sonido.addEventListener("click", () => { window.fiestaSound?.toggle(); pintarSonido(); });
  pintarSonido();
  return [tema, sonido];
}

export function pintarMenu(app, datos = {}, contexto) {
  const perfil = estado.perfil;
  if (!perfil) { ir("perfil"); return; }
  const shell=frame(app,contexto);
  const editar=()=>ir("perfil",{volver:true});
  const guia=()=>ir("catalogo",{consulta:true});
  const jugador=button(perfil.nombre,editar,"chip");
  jugador.prepend(face(perfil.personaje,36));
  jugador.ariaLabel="Editar mi personaje";
  const [tema, sonido] = controlesRapidos(contexto);
  const settings=button("",()=>ir("ajustes"),"icon-btn");
  settings.ariaLabel="Ajustes";settings.append(icon("settings"));
  shell.append(el("header",{},jugador,tema,sonido,settings),
   el("h1",{class:"logo"},"FIESTA",el("span",{},"PARTY")),
   el("div",{class:"group"},...[1,2,0,3,4].map(i=>face(i?encode(cast[i]):perfil.personaje,64))));
  if (!estado.guardadoOk) shell.append(el("small",{role:"alert"},"El navegador no pudo guardar tu perfil."));
  const sala=salaGuardada();
  if(sala)shell.append(button("Volver a tu sala · "+sala,()=>ir("unirse",{codigo:sala,auto:true},{sinHistorial:true}),"t"));
  shell.append(button("JUGAR",()=>ir("modalidad"),"y playNow"),
    button("Un solo celular",()=>{estado.modalidad="local";ir("catalogo",{modalidad:"local",origen:"menu"})},"single"),
    el("div",{class:"row"},button("Crear sala",()=>ir("sala-nueva"),"t"),button("Unirme",()=>ir("unirse"),"b")),
    button("Modos de juego",guia,"guide"),
    el("nav",{},button("Inicio",()=>window.scrollTo(0,0),"y"),button("Modos",guia),button("Personaje",editar)));
}
export function pintarModalidad(app) {
  const opcion = (id, titulo, texto, color) => {
    const b = el("button", { type: "button", class: "modalidad", style: `--m:${color}` },
      el("strong", {}, titulo), el("span", {}, texto));
    b.addEventListener("click", () => { estado.modalidad = id; ir("catalogo", { modalidad: id, origen:"modalidad" }); });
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

function selectorTema() {
  const tema = window.fiestaTema;
  const grupo = el("div", { class: "ajustes-opciones", role: "group", "aria-labelledby": "titulo-tema" });
  for (const [valor, nombre] of [["auto", "Automático"], ["light", "Día"], ["dark", "Noche"]]) {
    const boton = el("button", {
      type: "button", class: "btn sec", "aria-pressed": String(tema.opcion === valor)
    }, nombre);
    boton.addEventListener("click", () => {
      tema.elegir(valor);
      for (const opcion of grupo.children) {
        opcion.setAttribute("aria-pressed", String(opcion === boton));
      }
    });
    grupo.append(boton);
  }
  return grupo;
}

export function pintarAjustes(app) {
  const zona = el("div", { class: "zona-conexion" });
  const sonido = el("button", {type:"button", class:"btn sec"}, window.fiestaSound?.enabled() ? "Sonido: activado" : "Sonido: desactivado");
  sonido.addEventListener("click", () => { window.fiestaSound?.toggle(); sonido.textContent = window.fiestaSound?.enabled() ? "Sonido: activado" : "Sonido: desactivado"; });
  const probar = el("button", { type: "button", class: "btn sec" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () => import("./connection-status.js?v=16.1.1").then(m => m.probarConexion(zona)));
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "Ajustes"),
    el("h2", { id: "titulo-tema" }, "Tema"),
    selectorTema(),
    el("p", {}, "Automático sigue el tema de tu celular."),
    sonido,
    el("p", {}, "Prueba si la app puede conectarse a Firebase, que se usa para jugar en línea."),
    probar, zona));
}
