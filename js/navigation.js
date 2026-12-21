// Cambio de pantallas con transición e historial (Etapas 2-3). Cada pantalla es una función registrada por nombre.
// Con el historial, el botón "atrás" del celular o del navegador vuelve a la pantalla anterior en vez de salir de la página.
import { el, conSvg } from "./dom.js?v=19.8.1";

const pantallas = new Map();
let actual = null, turno = 0, primera = true, limpiezas = [];
// Pantallas de paso: hacen algo y siguen (cargar, crear una sala). No se guardan en el historial: si lo estuvieran,
// el botón "atrás" las repetiría (por ejemplo, creando otra sala).
const DE_PASO = new Set(["carga", "sala-nueva"]);

export const esperar = ms => new Promise(r => setTimeout(r, ms));
export const sinMovimiento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export function registrar(nombre, pintar) { pantallas.set(nombre, pintar); }
// Una pantalla registra aquí lo que debe apagar al irse (escuchas de Firebase, temporizadores...).
export function alSalir(fn) { limpiezas.push(fn); }

function anotarHistorial(nombre, datos, reemplazar) {
  try {
    const anterior = primera ? null : reemplazar ? history.state?.anterior : history.state?.n;
    const marca = { n: nombre, d: JSON.parse(JSON.stringify(datos)), anterior };
    if (primera || reemplazar) history.replaceState(marca, ""); else history.pushState(marca, "");
  } catch { /* sin historial: la app sigue funcionando */ }
  primera = false;
}

// Un panel usa Atrás sin desmontar la pantalla, su carrusel ni su posición de lectura.
let cambiarPanel;
export function panelDePantalla(contexto, mostrar) {
  let desmontar;
  cambiarPanel = (abierto, datos) => {
    if (abierto === !!desmontar) return false;
    if (abierto) desmontar = mostrar(cerrar, datos);
    else { desmontar(); desmontar = null; }
    return true;
  };
  function cerrar() {
    if (history.state?.panel) history.back();
    else cambiarPanel(false);
  }
  contexto.alSalir(() => {
    desmontar?.();
    cambiarPanel = null;
  });
  if (history.state?.panel) cambiarPanel(true);
  return datos => {
    if (desmontar || !contexto.vigente()) return;
    try {
      history.pushState({ ...history.state, n: actual, anterior: actual, panel: true }, "");
    } catch { /* el botón de cierre funciona también sin historial */ }
    cambiarPanel(true, datos);
  };
}

// Retroceder no debe añadir otra visita. Solo usamos Atrás si el destino
// coincide con la entrada previa de la app, nunca para salir del sitio.
export function regresar(destino, datos = {}) {
  const marca = window.history?.state;
  if (DE_PASO.has(actual) && marca && pantallas.has(marca.n)) {
    return ir(marca.n, marca.d, { desdeHistorial: true });
  }
  if (marca?.n === actual && marca.anterior === destino) {
    window.history.back();
    return;
  }
  return ir(destino, datos, { reemplazar: true });
}

// sinHistorial: la pantalla se muestra pero no queda en el historial (para pasos que solo redirigen).
// reemplazar: ocupa el lugar de la pantalla actual en el historial (por ejemplo, del lobby a la partida).
export async function ir(nombre, datos = {}, { desdeHistorial = false, sinHistorial = false, reemplazar = false } = {}) {
  const pintar = pantallas.get(nombre);
  if (!pintar) throw new Error(`Pantalla desconocida: ${nombre}`);
  const mio = ++turno, app = document.getElementById("app");
  app.classList.remove("entra");
  if (actual && !sinMovimiento()) { app.classList.add("sale"); await esperar(75); }
  if (mio !== turno) return; // otra navegación llegó después
  app.classList.remove("sale");
  window.fiestaSound?.parar?.();
  const pendientes = limpiezas; limpiezas = [];
  pendientes.forEach(f => { try { f(); } catch (err) { console.warn("[Fiesta Party] limpieza:", err); } });
  app.replaceChildren();
  app.dataset.screen=nombre;
  actual = nombre;
  const contexto = { vigente: () => mio === turno,
    alSalir(fn) { if (mio === turno) limpiezas.push(fn); else fn(); } };
  if (!desdeHistorial && !sinHistorial && !DE_PASO.has(nombre)) anotarHistorial(nombre, datos, reemplazar);
  await pintar(app, datos, contexto);
  if (!contexto.vigente()) return;
  if (!sinMovimiento()) {
    app.classList.add("entra");
    const finEntrada = setTimeout(() => app.classList.remove("entra"), 200);
    contexto.alSalir(() => clearTimeout(finEntrada));
  }
  if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
}

window.addEventListener("popstate", e => {
  const m = e.state;
  if (m?.n === actual && cambiarPanel?.(!!m.panel)) return;
  if (m && pantallas.has(m.n)) ir(m.n, m.d || {}, { desdeHistorial: true });
});

// Pantalla de carga: muestra al personaje un momento y pasa al destino.
registrar("carga", (app, { svg = "", texto = "Preparando la fiesta…", ms = 1300, destino = "menu", datosDestino = {} }, contexto) => {
  const espera = sinMovimiento() ? 400 : ms;
  app.append(el("section", { class: "tarjeta carga", role: "status" },
    conSvg("div", { class: "avatar-carga" }, svg),
    el("h1", {}, texto),
    el("div", { class: "barra", "aria-hidden": "true" }, el("i", { style: `animation-duration:${espera}ms` }))));
  const timer = setTimeout(() => { if (contexto.vigente()) ir(destino, datosDestino); }, espera);
  contexto.alSalir(() => clearTimeout(timer));
});
