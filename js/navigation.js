// Cambio de pantallas con transición e historial (Etapas 2-3). Cada pantalla es una función registrada por nombre.
// Con el historial, el botón "atrás" del celular o del navegador vuelve a la pantalla anterior en vez de salir de la página.
import { el, conSvg } from "./dom.js";

const pantallas = new Map();
let actual = null, turno = 0, primera = true;

export const esperar = ms => new Promise(r => setTimeout(r, ms));
export const sinMovimiento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const pantallaActual = () => actual;
export function registrar(nombre, pintar) { pantallas.set(nombre, pintar); }

function anotarHistorial(nombre, datos) {
  try {
    const marca = { n: nombre, d: JSON.parse(JSON.stringify(datos)) };
    if (primera) history.replaceState(marca, ""); else history.pushState(marca, "");
  } catch { /* sin historial: la app sigue funcionando */ }
  primera = false;
}

export async function ir(nombre, datos = {}, { desdeHistorial = false } = {}) {
  const pintar = pantallas.get(nombre);
  if (!pintar) throw new Error(`Pantalla desconocida: ${nombre}`);
  const mio = ++turno, app = document.getElementById("app");
  if (actual && !sinMovimiento()) { app.classList.add("sale"); await esperar(180); }
  if (mio !== turno) return; // otra navegación llegó después
  app.classList.remove("sale");
  app.replaceChildren();
  actual = nombre;
  await pintar(app, datos);
  if (!desdeHistorial && nombre !== "carga") anotarHistorial(nombre, datos); // la carga es de paso: no queda en el historial
  if (!sinMovimiento()) { app.classList.add("entra"); setTimeout(() => app.classList.remove("entra"), 400); }
  if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
}

window.addEventListener("popstate", e => {
  const m = e.state;
  if (m && pantallas.has(m.n)) ir(m.n, m.d || {}, { desdeHistorial: true });
});

// Pantalla de carga: muestra al personaje un momento y pasa al destino.
registrar("carga", (app, { svg = "", texto = "Preparando la fiesta…", ms = 1300, destino = "menu" }) => {
  const espera = sinMovimiento() ? 400 : ms;
  app.append(el("section", { class: "tarjeta carga", role: "status" },
    conSvg("div", { class: "avatar-carga" }, svg),
    el("h1", {}, texto),
    el("div", { class: "barra", "aria-hidden": "true" }, el("i", { style: `animation-duration:${espera}ms` }))));
  setTimeout(() => { if (actual === "carga") ir(destino); }, espera);
});
