import { el, conSvg } from "./dom.js?v=19.3.0";

function vaso() {
  return conSvg("span", { class: "shot-vaso", "aria-hidden": "true" },
    `<svg viewBox="0 0 48 52" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
      <path d="M7 10h34l-5 37H12Z" fill="var(--panel)"/>
      <path d="M9 23q7-5 15 0t15 0l-3 19H12Z" fill="var(--sun)"/>
      <path d="m15 16 2 16" stroke="white" stroke-linecap="round"/>
      <path d="M23 10a10 10 0 0 1 20 0Z" fill="var(--mint)"/>
    </svg>`);
}

export function abrirShot(botonAccion, lanzar) {
  const ventana = el("dialog", { class: "shot-previa", "aria-labelledby": "shot-titulo" });
  const confirmar = botonAccion("Lanzar el dado", "play shot-lanzar", () => {
    ventana.close();
    return lanzar();
  });
  ventana.append(vaso(), el("h2", { id: "shot-titulo" }, "¿Usar un salvavidas?"),
    el("p", {}, "Saltas tu turno y el dado decide de 1 a 3 shots. El grupo recibe una consigna sorpresa."),
    el("small", {}, "Brindis opcional. También vale sin alcohol."),
    confirmar, botonAccion("Cancelar", "sec", () => ventana.close()));
  document.body.append(ventana);
  ventana.addEventListener("close", () => ventana.remove(), { once: true });
  ventana.showModal();
  return ventana;
}

// La misma combinación de turno y tirada da la misma consigna en todos los celulares.
const consignas = [
  "Todos imiten la cara que puso al ver el dado.",
  "A la de tres, señalen a quien más necesitaba este salvavidas.",
  "¡Foto imaginaria! Posen como si los acabaran de atrapar.",
  "Inventen un apodo para quien se acaba de salvar.",
  "Todos hagan el sonido de una fuga en cámara lenta.",
  "Denle una ovación como si acabara de ganar un Óscar."
];

export function resultadoShot(numero, turno, animar, final = null) {
  const caras = [1, 2, 3].map(n => el("span", { class: "shot-cara" },
    ...Array.from({ length: n }, () => el("i", {}))));
  const dado = el("div", { class: "shot-dado", "aria-hidden": "true" },
    ...caras.filter((_, i) => i !== numero - 1), caras[numero - 1]);
  const panel = el("div", { class: "shot-resultado" + (animar ? " shot-tirada" : ""), role: "status" },
    el("strong", { class: "shot-sello" }, final ? "Dado de la derrota" : "¡Turno salvado!"), dado,
    el("div", { class: "shot-premio" },
      el("strong", {}, numero + (numero === 1 ? " SHOT" : " SHOTS")),
      el("div", { class: "shot-vasos" }, ...Array.from({ length: numero }, vaso)),
      ...(final && !final.excusa ? [] : [
        el("b", {}, final ? "La excusa del siglo" : "Para el grupo"),
        el("p", {}, final ? final.excusa : consignas[(turno + numero - 1) % consignas.length])]),
      el("small", {}, final?.aviso ?? "Brindis opcional. También vale sin alcohol.")));
  panel.querySelector(".shot-vaso:last-child").addEventListener("animationend", () => {
    panel.classList.remove("shot-tirada");
  }, { once: true });
  return panel;
}
