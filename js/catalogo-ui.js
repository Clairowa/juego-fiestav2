import { arte } from "./portada.js?v=20.3.0";
import { gatito } from "./gatitos.js?v=20.3.0";
import { el, conSvg } from "./dom.js?v=20.3.0";
import { cargarModos, seleccionar } from "./catalog.js?v=20.3.0";
import { ir, regresar } from "./navigation.js?v=20.3.0";
import { entradaSala } from "./unirse.js?v=20.3.0";
import { controlesRapidos, marca, icon, accesosSala, opcionesJuego } from "./menu.js?v=20.3.0";
import { nocheLocal } from "./resumen.js?v=20.3.0";

const clave = "fiesta-favoritos";
const favoritos = new Set();
try {
  const lista = JSON.parse(localStorage.getItem(clave));
  if (Array.isArray(lista)) lista.forEach((id) => favoritos.add(id));
} catch {}
function boton(clase, accion, ...contenido) {
  const b = el("button", { type: "button", class: clase }, ...contenido);
  b.onclick = accion;
  return b;
}

// Prioridades visuales por ID. Cada juego nuevo se añade al final con su ilustración de catálogo.
const modalidades = [
  ["todos", "Todos"],
  ["local", "Un celular", "phone"],
  ["online", "En línea", "wifi"],
];
const destacados = [
  "el-sospechoso",
  "paranoia",
  "fiesta-casino",
  "el-impostor",
  "bomba-de-palabras",
  "fiesta-cards",
  "dibuja-y-adivina",
  "yo-nunca-nunca",
  "verdad-o-reto",
  "palabra-prohibida",
  "charadas",
  "cuanto-me-conoces",
  "quien-es-mas-probable",
  "a-o-b",
  "quien-soy",
];
const mosaico = [
  "yo-nunca-nunca",
  "verdad-o-reto",
  "bomba-de-palabras",
  "quien-es-mas-probable",
  "fiesta-cards",
  "dibuja-y-adivina",
];
function ordenar(lista, orden) {
  const prioridades = new Map(orden.map((id, i) => [id, i]));
  const prioridad = (m) => prioridades.get(m.id) ?? orden.length;
  return [...lista].sort((a, b) => prioridad(a) - prioridad(b));
}

// Solo montamos un SVG. El botón y los puntos se conservan al deslizar o usar las flechas.
function carrusel(lista, vista, detalle) {
  let indice = Math.max(
    0,
    lista.findIndex((m) => m.id === vista.destacado),
  );
  let inicio = null,
    deslizado = false;
  const zona = el("section", {
    class: "carrusel-gatos",
    "aria-label": "Juegos destacados",
    "aria-roledescription": "carrusel",
  });
  const tarjeta = boton("cat-banner", (e) => {
    if (!deslizado || e.detail === 0) detalle(lista[indice]);
  });
  const puntos = el("div", { class: "ex-puntos" });
  for (const [i, m] of lista.entries()) {
    const punto = boton("ex-punto", () => mover(i));
    punto.setAttribute("aria-label", "Mostrar " + m.nombre);
    puntos.append(punto);
  }
  function mover(i) {
    indice = (i + lista.length) % lista.length;
    const m = lista[indice];
    vista.destacado = m.id;
    tarjeta.dataset.juego = m.id;
    tarjeta.style.setProperty("--juego", m.color);
    tarjeta.setAttribute("aria-label", "Jugar a " + m.nombre + ", " + m.guia.jugadores + " jugadores");
    const svg = gatito(m.id);
    tarjeta.replaceChildren(
      el(
        "span",
        { class: "cat-copy" },
        el("small", {}, icon("users"), m.guia.jugadores + " jugadores"),
        el("strong", { "aria-live": "polite" }, m.nombre),
        el("b", {}, "Jugar", icon("play")),
      ),
      svg ? conSvg("span", { class: "cat-gato", "aria-hidden": "true" }, svg) : arte(m),
    );
    for (const [j, punto] of [...puntos.children].entries()) punto.setAttribute("aria-current", String(j === indice));
  }
  tarjeta.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    deslizado = false;
    inicio = e;
    tarjeta.setPointerCapture(e.pointerId);
  };
  tarjeta.onpointercancel = () => {
    inicio = null;
  };
  tarjeta.onpointerup = (e) => {
    if (!inicio || inicio.pointerId !== e.pointerId) return;
    const dx = e.clientX - inicio.clientX,
      dy = e.clientY - inicio.clientY;
    inicio = null;
    deslizado = Math.max(Math.abs(dx), Math.abs(dy)) > 28;
    if (deslizado && Math.abs(dx) > Math.abs(dy)) mover(indice + (dx < 0 ? 1 : -1));
  };
  zona.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    mover(indice + (e.key === "ArrowRight" ? 1 : -1));
    if (puntos.contains(e.target)) puntos.children[indice].focus({ preventScroll: true });
  };
  mover(indice);
  zona.append(tarjeta, puntos);
  puntos.hidden = lista.length < 2;
  return zona;
}

function favorito(m) {
  const b = boton("btn sec", () => {
    if (favoritos.has(m.id)) favoritos.delete(m.id);
    else favoritos.add(m.id);
    try {
      localStorage.setItem(clave, JSON.stringify([...favoritos]));
    } catch {}
    actualizar();
  });
  function actualizar() {
    const si = favoritos.has(m.id);
    b.textContent = si ? "♥ Quitar de favoritos" : "♡ Guardar en favoritos";
    b.setAttribute("aria-pressed", String(si));
  }
  actualizar();
  return b;
}

function fichaJuego(raiz, m, tipo) {
  const dibujo = gatito(m.id);
  raiz.append(
    el("div", { class: "cat-hero", style: "--juego:" + m.color }, dibujo ? conSvg("span", {}, dibujo) : arte(m)),
    el("h2", { class: "cat-nombre" }, m.nombre),
    el("strong", {}, m.guia.jugadores + " jugadores · " + m.guia.tiempo),
    el("p", {}, m.guia.objetivo),
  );
  raiz.append(...opcionesJuego(m, tipo));
  raiz.append(
    el(
      "details",
      { class: "cat-info" },
      el("summary", {}, "Cómo se juega"),
      el("ol", { class: "cat-pasos" }, ...m.guia.pasos.map((p) => el("li", {}, p))),
    ),
    favorito(m),
  );
}

export async function pintarCatalogo(app, datos = {}, contexto) {
  const vista = { ...datos, modalidad: datos.modalidad || "todos", filtro: datos.filtro || "Todos" };
  const raiz = el("section", { class: "fiesta-catalogo" });
  const origen = vista.ficha ? "catalogo" : "menu";
  const atras = boton("cat-atras", () => regresar(origen, { modalidad: vista.modalidad }), icon("back"));
  atras.setAttribute("aria-label", "Volver");
  const cabecera = el(
    "header",
    {},
    atras,
    vista.ficha ? el("h1", {}, "Jugar") : marca(true),
    ...controlesRapidos(contexto),
  );
  raiz.append(cabecera);
  app.append(raiz);
  let modos;
  try {
    modos = await cargarModos();
  } catch {
    raiz.append(el("p", { role: "alert" }, "No se pudo cargar el catálogo. Vuelve a intentarlo."));
    return;
  }
  if (!contexto.vigente()) return;
  const disponibles = () => seleccionar(modos, vista.modalidad, "Todos", favoritos);
  if (vista.ficha) {
    const m = disponibles().find((m) => m.id === vista.ficha);
    if (m) fichaJuego(raiz, m, vista.modalidad);
    else raiz.append(el("p", { role: "alert" }, "Juego no disponible en esta modalidad."));
    return;
  }
  raiz.classList.add("escaparate");
  const contenido = el("div", { class: "cat-scroll" });
  function guardar() {
    try {
      if (history.state?.n === "catalogo")
        history.replaceState({ ...history.state, d: { ...vista, y: contenido.scrollTop } }, "");
    } catch {}
  }
  function detalle(m) {
    guardar();
    ir("catalogo", { modalidad: vista.modalidad, ficha: m.id });
  }
  const guia = boton(
    "icon-btn abrir-guia",
    () => {
      guardar();
      ir("catalogo", { consulta: true, desdeCatalogo: true });
    },
    icon("book"),
  );
  guia.setAttribute("aria-label", "Cómo se juega");
  cabecera.append(guia);
  const tabs = el("nav", { class: "cat-tabs", "aria-label": "Modalidad" });
  const extra = el("div", { class: "cat-filtros" });
  const fila = el("div", { class: "cat-fila" });
  const grid = el("div", { class: "cat-grid" });
  const portadaActual = el("div");
  const aviso = el("div", { class: "cat-activo" });
  const pie = accesosSala(entradaSala(contexto));
  pie.addEventListener("click", guardar, true);
  raiz.append(contenido, pie);
  contenido.append(portadaActual, tabs, aviso);
  const noche = nocheLocal();
  if (noche) {
    const resumen = boton(
      "cat-noche",
      () => {
        guardar();
        ir("noche-local");
      },
      el("span", { "aria-hidden": "true" }, "★"),
      "Resumen de la noche",
      el("small", {}, noche.partidas + (noche.partidas === 1 ? " partida" : " partidas")),
      el("span", { "aria-hidden": "true" }, "›"),
    );
    contenido.append(resumen);
  }
  contenido.append(grid, fila, extra);
  function cambiar(modalidad, filtro = "Todos") {
    vista.modalidad = modalidad;
    vista.filtro = filtro;
    pintar();
    contenido.scrollTop = 0;
  }
  for (const [tipo, nombre, simbolo] of modalidades) {
    const b = boton("", () => cambiar(tipo), ...(simbolo ? [icon(simbolo)] : []), nombre);
    b.dataset.tipo = tipo;
    tabs.append(b);
  }
  function pintar() {
    for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.dataset.tipo === vista.modalidad));
    const resumen = contenido.querySelector(".cat-noche");
    if (resumen) resumen.hidden = vista.modalidad === "online";
    const lista = seleccionar(modos, vista.modalidad, vista.filtro, favoritos);
    const etiquetas = ["Todos", "Favoritos", "Express", ...new Set(disponibles().flatMap((m) => m.etiquetas || []))];
    extra.replaceChildren(
      ...etiquetas.map((t) => {
        const b = boton("", () => cambiar(vista.modalidad, t), t);
        b.setAttribute("aria-pressed", String(t === vista.filtro));
        return b;
      }),
    );
    aviso.replaceChildren();
    if (vista.filtro !== "Todos") aviso.append(boton("", () => cambiar(vista.modalidad), vista.filtro + " ×"));
    portadaActual.replaceChildren(...(lista.length ? [carrusel(ordenar(lista, destacados), vista, detalle)] : []));
    grid.replaceChildren(
      ...ordenar(lista, mosaico).map((m) => {
        const b = boton("cat-mini", () => detalle(m), arte(m), el("strong", {}, m.nombre));
        b.style.setProperty("--juego", m.color);
        return b;
      }),
    );
    if (!lista.length)
      grid.append(
        el("p", { class: "cat-vacio", role: "status" }, "Abre la ficha de un juego para guardarlo en favoritos."),
      );
    const azar = boton("cat-azar", () => detalle(lista[Math.floor(Math.random() * lista.length)]), "⚄ Sorpréndeme");
    azar.disabled = !lista.length;
    fila.replaceChildren(el("h2", {}, "Más filtros"), azar);
  }
  pintar();
  contenido.scrollTop = vista.y || 0;
}
