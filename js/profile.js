import {studio,button} from "./studio.js?v=12.3.4";
import {decode} from "./portrait.js?v=12.3.4";
// Perfil / Vestidor Club. Conserva el catálogo, los datos guardados y la entrada a las salas.
import { el, conSvg } from "./dom.js?v=12.3.4";
import { ir, regresar } from "./navigation.js?v=12.3.4";
import { estado, guardarPerfil } from "./state.js?v=12.3.4";
import * as P from "./characters.js?v=12.3.4";
import { MAX_NOMBRE, limpiarNombre } from "./players.js?v=12.3.4";
import { club, icon, accion } from "./menu.js?v=12.3.4";

const TABS = [
  ["listos", "Personajes", "star"], ["cuerpo", "Cuerpo", "body"], ["color", "Color", "palette"],
  ["ropa", "Ropa", "shirt"], ["sombrero", "Sombrero", "hat"], ["cara", "Cara", "face"], ["objeto", "Objeto", "gift"]
];
const COLECCION = { cuerpo: "cuerpos", ropa: "ropas", sombrero: "sombreros", cara: "caras", objeto: "objetos" };
const miniatura = sel => `<svg viewBox="0 0 120 130" aria-hidden="true" focusable="false">${P.dibujo(sel)}</svg>`;

export function pintarPerfil(app, datos = {}, contexto) {
  const editando = !!datos.volver;
  const cat = P.catalogo();
  let sel = P.normalizar(estado.perfil && estado.perfil.personaje) || P.azarListo();
  if(!datos.clasico)return studio(app,datos,contexto);
  if(decode(sel))sel=P.azarListo();
  let tab = "listos";
  const shell = club(app, contexto, "ward-shell");
  const grande = el("div", { class: "dressing-avatar" });
  const nombrePj = el("strong"), rasgo = el("p"), resumen = el("p");
  const tabs = el("div", { class: "ward-tabs", role: "tablist", "aria-label": "Categorías del vestidor" });
  const panel = el("div", { class: "ward-options", id: "panel-piezas", role: "tabpanel" });
  const cantidad = el("span", { class: "closet-count" });
  const entrada = el("input", { id:"nombre", type:"text", maxlength:MAX_NOMBRE, placeholder:"Escribe tu nombre", autocomplete:"off", "aria-describedby":"error-nombre" });
  const error = el("p", { class:"name-error", id:"error-nombre", role:"alert" });
  const contador = el("small");
  entrada.value = estado.perfil ? estado.perfil.nombre : "";
  let opciones = [];

  function pintarGrande(pop) {
    grande.innerHTML = P.svg(sel, "Tu personaje");
    if (pop) { grande.classList.remove("bump"); void grande.offsetWidth; grande.classList.add("bump"); }
    const listo = P.listoDe(sel);
    nombrePj.textContent = listo ? listo.nombre : "Personaje a tu medida";
    rasgo.textContent = listo ? listo.rasgo : "Una combinación única, hecha por ti.";
    resumen.textContent = P.resumen(sel);
  }

  function actualizarActivos() {
    opciones.forEach(({ b, activo }) => b.setAttribute("aria-pressed", String(activo())));
  }
  function opcion(contenido, nombre, activo, alElegir) {
    const b = el("button", { type:"button", class:"ward-option", "aria-pressed":String(activo()), "aria-label":nombre });
    if (typeof contenido === "string") b.innerHTML = contenido; else b.append(contenido);
    b.append(el("span", {}, nombre));
    // No se vuelve a dibujar toda la cuadrícula al elegir: cada miniatura ya representa esa pieza.
    b.addEventListener("click", () => { alElegir(); pintarGrande(true); actualizarActivos(); });
    opciones.push({ b, activo });
    panel.append(b);
  }

  function pintarOpciones() {
    panel.replaceChildren();
    opciones = [];
    panel.setAttribute("aria-labelledby", "tab-" + tab);
    const poner = (campo, valor) => () => { sel = { ...sel, [campo]: valor }; };
    if (tab === "listos") {
      cat.listos.forEach(l => opcion(miniatura(l.sel), l.nombre, () => P.igual(sel, l.sel), () => { sel = { ...l.sel }; }));
    } else if (tab === "color") {
      cat.colores.forEach(c => {
        const punto = el("span", { class:"swatch", "aria-hidden":"true" });
        punto.style.background = c.hex;
        opcion(punto, c.nombre, () => sel.color === c.id, poner("color", c.id));
      });
    } else if (tab === "ropa" && !cat.cuerpos[sel.cuerpo].ropa) {
      panel.append(el("p", { class:"closet-empty" }, "Este cuerpo no usa ropa. Puedes probar con sombreros, caras u objetos."));
    } else {
      if (tab !== "cuerpo") opcion(miniatura({ ...sel, [tab]:null }), "Sin " + tab, () => !sel[tab], poner(tab, null));
      Object.entries(cat[COLECCION[tab]]).forEach(([id, pieza]) =>
        opcion(miniatura({ ...sel, [tab]:id }), pieza.nombre, () => sel[tab] === id, poner(tab, id)));
    }
    cantidad.textContent = opciones.length + (tab === "listos" ? " personajes" : opciones.length === 1 ? " opción" : " opciones");
    panel.scrollTop = 0;
  }

  function cambiarTab(id, enfocar = false) {
    tab = id;
    tabs.replaceChildren();
    TABS.forEach(([id, nombre, simbolo], i) => {
      const b = el("button", { type:"button", class:"ward-tab", role:"tab", id:"tab-"+id,
        "aria-selected":String(id === tab), "aria-controls":"panel-piezas", tabindex:id === tab ? "0" : "-1" }, icon(simbolo), el("span", {}, nombre));
      b.addEventListener("click", () => cambiarTab(id, true));
      b.addEventListener("keydown", e => {
        if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const j = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
        cambiarTab(TABS[j][0], true);
      });
      tabs.append(b);
    });
    pintarOpciones();
    if (enfocar) tabs.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  }

  function actualizarNombre() {
    contador.textContent = entrada.value.length + "/" + MAX_NOMBRE;
    error.textContent = "";
    entrada.removeAttribute("aria-invalid");
  }
  function jugar() {
    const nombre = limpiarNombre(entrada.value);
    if (!nombre) {
      error.textContent = "Escribe tu nombre para jugar.";
      entrada.setAttribute("aria-invalid", "true");
      entrada.focus();
      return;
    }
    guardarPerfil({ nombre, personaje:sel });
    if (editando) ir("menu");
    else {
      const pendiente = estado.salaPendiente;
      estado.salaPendiente = null;
      ir("carga", { svg:P.svg(sel,"Tu personaje"), texto:`¡Listo, ${nombre}!`, destino:pendiente ? "unirse" : "menu", datosDestino:pendiente ? { codigo:pendiente } : {} });
    }
  }

  const azar = el("button", { type:"button", class:"dressing-shuffle" }, icon("dice"), "Al azar");
  azar.addEventListener("click", () => { sel = P.azarSel(); pintarGrande(true); pintarOpciones(); });
  entrada.addEventListener("input", actualizarNombre);
  entrada.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) jugar(); });

  const escenario = el("section", { class:"dressing", "aria-label":"Vista previa de tu personaje" },
    el("span", { class:"dressing-tag" }, "TU AVATAR"), azar,
    ...[["a","✷"],["b","✦"],["c","✧"]].map(([clase, simbolo]) => el("span", { class:"dressing-star "+clase, "aria-hidden":"true" }, simbolo)),
    el("div", { class:"dressing-scene" }, el("div", { class:"dressing-floor", "aria-hidden":"true" }), grande),
    el("div", { class:"dressing-desc", "aria-live":"polite" }, nombrePj, rasgo));
  const nombreCampo = el("section", { class:"name-field" },
    el("label", { class:"name-label", for:"nombre" }, "Tu nombre", contador), entrada, error);
  const vestidor = el("section", { class:"wardrobe", "aria-label":"Vestidor" },
    el("div", { class:"closet-top" }, el("div", {}, el("h2", {}, "Vestidor"), el("p", {}, "Combina las piezas a tu estilo.")), cantidad),
    tabs, panel,
    el("details", { class:"ward-summary" }, el("summary", {}, "Ver piezas seleccionadas"), resumen),
    el("div", { class:"ward-save" }, accion({ id:"save", titulo:editando ? "¡LISTO!" : "¡A JUGAR!",
      sub:editando ? "Guardar y volver al menú" : "Guardar mi personaje y continuar", ico:"check", flecha:true, abrir:jugar })));
  shell.append(
    el("header", { class:"ward-top" }, button("‹",()=>regresar("perfil",{volver:editando}),"ward-back"),
      el("div", { class:"ward-heading" }, el("span", {}, "Tu estilo, tus reglas"), el("h1", {}, editando ? "Mi personaje" : "Crea tu personaje")),
      el("img", { class:"ward-brand", src:"assets/logo-club.svg?v=12.3.4", alt:"Fiesta Party" })),
    el("div", { class:"ward-grid" }, el("div", { class:"ward-left" }, escenario, nombreCampo), vestidor),
    el("footer", { class:"ward-foot" }, el("span", {}, "Fiesta Party · Vestidor Club"), el("span", {}, "v12.3.4")));
  actualizarNombre();
  cambiarTab("listos");
  pintarGrande(false);
}
