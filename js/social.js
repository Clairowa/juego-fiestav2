import { instalar, icono } from "./reacciones.js?v=19.4.0";
import { el } from "./dom.js?v=19.4.0";

export function barraSocial({ juego, contexto, canal }) {
  const barra = el("div", { class: "social", "aria-label": "Extras de partida" });
  const aviso = el("small", { class: "social-nota" });
  const capa = el("div", { class: "globos", "aria-live": "polite" });
  const botones = el("div", { class: "gestos" });
  const boton = (texto, fn) => {
    const b = el("button", { type: "button" }, texto);
    b.onclick = fn;
    return b;
  };
  barra.hidden = true;
  if (juego !== "fiesta-cards") {
    const colectiva = instalar({ barra, botones, aviso, capa, canal, contexto, boton });
    barra.append(botones, aviso, capa);
    return { barra, colectiva };
  }

  // En las cartas hay cinco gestos individuales. No hay encuestas ni misiones.
  let pausa = 0, local = false;
  const cierres = new Map();
  function retirar(globo) {
    clearTimeout(cierres.get(globo));
    cierres.delete(globo);
    globo.remove();
  }
  function limpiar() {
    for (const globo of cierres.keys()) retirar(globo);
  }
  const nombres = ["Risa", "Sorpresa", "Fuego", "Me muero", "Aplausos"];
  function animar(i, nombre) {
    if (barra.hidden || !nombres[i] || document.hidden || !contexto.vigente()) return;
    const globo = el("span", {}, icono(i), el("small", {}, nombre));
    if (capa.childElementCount >= 3) retirar(capa.firstChild);
    capa.append(globo);
    cierres.set(globo, setTimeout(() => retirar(globo), 1600));
    window.fiestaSound?.play("reaccion");
  }
  function sinConexion() {
    local = true;
    aviso.textContent = "Reacciones solo en este celular";
  }
  const conexion = canal(animar, sinConexion);
  nombres.forEach((nombre, i) => {
    const b = boton(icono(i), () => {
      if (Date.now() < pausa) return;
      pausa = Date.now() + 1250;
      animar(i, "Tú");
      if (!local) conexion.enviar(i).catch(sinConexion);
    });
    b.setAttribute("aria-label", nombre);
    botones.append(b);
  });
  barra.append(botones, aviso, capa);
  contexto.alSalir(() => {
    conexion.cerrar();
    limpiar();
  });
  return { barra, ocultar(fin) {
    barra.hidden = fin;
    if (fin) limpiar();
  }};
}
