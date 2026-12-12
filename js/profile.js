// Pantalla de perfil (Etapa 2): nombre, personaje armado por piezas, vista previa, Al azar y PLAY.
import { el, conSvg } from "./dom.js?v=11.6.1";
import { ir } from "./navigation.js?v=11.6.1";
import { estado, guardarPerfil } from "./state.js?v=11.6.1";
import * as P from "./characters.js?v=11.6.1";
import { MAX_NOMBRE, limpiarNombre } from "./players.js?v=11.6.1";

const TABS = [["listos", "Listos"], ["cuerpo", "Cuerpo"], ["color", "Color"], ["ropa", "Ropa"], ["sombrero", "Sombrero"], ["cara", "Cara"], ["objeto", "Objeto"]];
const COLECCION = { cuerpo: "cuerpos", ropa: "ropas", sombrero: "sombreros", cara: "caras", objeto: "objetos" };
const miniatura = sel => `<svg viewBox="0 0 120 130" aria-hidden="true" focusable="false">${P.dibujo(sel)}</svg>`;

export function pintarPerfil(app, datos = {}) {
  const editando = !!datos.volver; // viene del menú ("Mi personaje")
  const cat = P.catalogo();
  let sel = P.normalizar(estado.perfil && estado.perfil.personaje) || P.azarListo();
  let tab = "listos";

  const grande = el("div", { class: "grande" });
  const nombrePj = el("p", { class: "nombre-pj" }), rasgo = el("p", { class: "rasgo" }), resumen = el("p", { class: "resumen" });
  const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Piezas del personaje" });
  const panel = el("div", { class: "opciones", id: "panel-piezas", role: "tabpanel" });
  const entrada = el("input", { id: "nombre", type: "text", maxlength: MAX_NOMBRE, placeholder: "Escribe tu nombre", autocomplete: "off", "aria-describedby": "error-nombre" });
  const error = el("p", { class: "error-msg", id: "error-nombre", role: "alert" });
  entrada.value = estado.perfil ? estado.perfil.nombre : "";

  function pintarGrande(pop) {
    grande.innerHTML = P.svg(sel, "Tu personaje");
    if (pop) { grande.classList.remove("pop"); void grande.offsetWidth; grande.classList.add("pop"); }
    const listo = P.listoDe(sel);
    nombrePj.textContent = listo ? listo.nombre : "Personaje a tu medida";
    rasgo.textContent = listo ? listo.rasgo : "Mezcla de varias piezas, único en la fiesta.";
    resumen.textContent = P.resumen(sel);
  }

  function opcion(contenido, nombre, activo, alElegir) {
    const b = el("button", { type: "button", class: "op", "aria-pressed": String(activo), "aria-label": nombre });
    if (typeof contenido === "string") b.innerHTML = contenido; else b.append(contenido);
    b.append(el("span", {}, nombre));
    b.addEventListener("click", alElegir);
    panel.append(b);
  }

  function pintarOpciones() {
    panel.replaceChildren();
    panel.setAttribute("aria-labelledby", "tab-" + tab);
    const poner = (campo, valor) => () => { sel = { ...sel, [campo]: valor }; refrescar(true); };
    if (tab === "listos") {
      cat.listos.forEach(l => opcion(miniatura(l.sel), l.nombre, P.igual(sel, l.sel), () => { sel = { ...l.sel }; refrescar(true); }));
    } else if (tab === "color") {
      cat.colores.forEach(c => { const punto = el("span", { class: "dot" }); punto.style.background = c.hex; opcion(punto, c.nombre, sel.color === c.id, poner("color", c.id)); });
    } else if (tab === "ropa" && !cat.cuerpos[sel.cuerpo].ropa) {
      panel.append(el("p", { class: "nota" }, "Este cuerpo no usa ropa. Prueba con sombrero, cara u objeto."));
    } else {
      if (tab !== "cuerpo") opcion(miniatura({ ...sel, [tab]: null }), "Sin " + tab, !sel[tab], poner(tab, null));
      Object.entries(cat[COLECCION[tab]]).forEach(([id, pieza]) => opcion(miniatura({ ...sel, [tab]: id }), pieza.nombre, sel[tab] === id, poner(tab, id)));
    }
  }

  function pintarTabs(enfocar) {
    tabs.replaceChildren();
    TABS.forEach(([id, nombre], i) => {
      const b = el("button", { type: "button", class: "tab", role: "tab", id: "tab-" + id, "aria-selected": String(id === tab), "aria-controls": "panel-piezas", tabindex: id === tab ? "0" : "-1" }, nombre);
      b.addEventListener("click", () => { tab = id; pintarTabs(); pintarOpciones(); });
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        tab = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0];
        pintarTabs(true); pintarOpciones();
      });
      tabs.append(b);
    });
    if (enfocar) tabs.querySelector('[aria-selected="true"]').focus();
  }

  function refrescar(pop) { pintarGrande(pop); pintarOpciones(); }

  function jugar() {
    const nombre = limpiarNombre(entrada.value);
    if (!nombre) {
      error.textContent = "Escribe tu nombre para jugar.";
      entrada.setAttribute("aria-invalid", "true");
      entrada.focus();
      return;
    }
    guardarPerfil({ nombre, personaje: sel });
    if (editando) ir("menu");
    else {
      const pendiente = estado.salaPendiente; estado.salaPendiente = null; // vino de un enlace ?sala=ABCD
      ir("carga", { svg: P.svg(sel, "Tu personaje"), texto: `¡Listo, ${nombre}!`, destino: pendiente ? "unirse" : "menu", datosDestino: pendiente ? { codigo: pendiente } : {} });
    }
  }

  const azar = el("button", { type: "button", class: "btn sec" });
  azar.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor"/></svg>`;
  azar.append("Al azar");
  azar.addEventListener("click", () => { sel = P.azarSel(); refrescar(true); });

  const play = el("button", { type: "button", class: "btn play" }, editando ? "Guardar y volver" : "PLAY");
  play.addEventListener("click", jugar);
  entrada.addEventListener("input", () => { error.textContent = ""; entrada.removeAttribute("aria-invalid"); });
  entrada.addEventListener("keydown", e => { if (e.key === "Enter") jugar(); });

  const atras = el("button", { type: "button", class: "volver" }, "← Volver sin guardar");
  atras.addEventListener("click", () => ir("menu"));
  app.append(el("section", { class: "perfil", "aria-label": "Tu perfil" },
    editando ? atras : el("img", {class:"fiesta-logo mini-logo", src:"assets/logo.webp", alt:"Fiesta Party"}),
    el("h1", {}, editando ? "Tu personaje" : "Crea tu personaje"),
    el("div", { class: "escena" }, el("div", { class: "rayos", "aria-hidden": "true" }), grande),
    nombrePj, rasgo, resumen, azar, tabs, panel,
    el("label", { for: "nombre" }, "Tu nombre"), entrada, error, play));
  pintarTabs();
  refrescar(false);
}
