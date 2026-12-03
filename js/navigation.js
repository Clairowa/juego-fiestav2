// Cambio de pantallas con transición (Etapa 2). Cada pantalla es una función registrada por nombre.
import { el, conSvg } from "./dom.js";

const pantallas = new Map();
let actual = null, turno = 0;

export const esperar = ms => new Promise(r => setTimeout(r, ms));
export const sinMovimiento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const pantallaActual = () => actual;
export function registrar(nombre, pintar) { pantallas.set(nombre, pintar); }

export async function ir(nombre, datos = {}) {
  const pintar = pantallas.get(nombre);
  if (!pintar) throw new Error(`Pantalla desconocida: ${nombre}`);
  const mio = ++turno, app = document.getElementById("app");
  if (actual && !sinMovimiento()) { app.classList.add("sale"); await esperar(180); }
  if (mio !== turno) return; // otra navegación llegó después
  app.classList.remove("sale");
  app.replaceChildren();
  actual = nombre;
  await pintar(app, datos);
  if (!sinMovimiento()) { app.classList.add("entra"); setTimeout(() => app.classList.remove("entra"), 400); }
  if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
}

// Pantalla de carga: muestra al personaje un momento y pasa al destino.
registrar("carga", (app, { svg = "", texto = "Preparando la fiesta…", ms = 1300, destino = "menu" }) => {
  const espera = sinMovimiento() ? 400 : ms;
  app.append(el("section", { class: "tarjeta carga", role: "status" },
    conSvg("div", { class: "avatar-carga" }, svg),
    el("h1", {}, texto),
    el("div", { class: "barra", "aria-hidden": "true" }, el("i", { style: `animation-duration:${espera}ms` }))));
  setTimeout(() => { if (actual === "carga") ir(destino); }, espera);
});
