// Las mismas mascotas del catálogo, en tarjetas pequeñas para la mesa en línea.
import { el, conSvg } from "./dom.js?v=19.8.1";
import { gatito } from "./gatitos.js?v=19.8.1";
import { avisoGrupo, maxGrupo } from "./portada.js?v=19.8.1";
import { icon } from "./menu.js?v=19.8.1";

function cartel(m, n, accion, activo) {
  const exceso = n > maxGrupo(m);
  const jugadores = accion && !exceso ? m.guia.jugadores : avisoGrupo(m, n);
  const etiqueta = el("small", {}, icon("users"), jugadores);
  const ficha = el(accion ? "button" : "div", {
    class: "cartel-sala " + (accion ? "cat-portada" : "juego-sala"),
    style: "--juego:" + m.color,
  }, el("strong", {}, m.nombre), etiqueta,
  conSvg("span", { class: "mascota-sala", "aria-hidden": "true" }, gatito(m.id) || m.ilustracion));
  if (exceso) etiqueta.classList.add("exceso");
  if (!accion) {
    ficha.append(el("span", { class: "tiempo-sala" }, m.guia.tiempo));
    return ficha;
  }
  ficha.type = "button";
  ficha.setAttribute("aria-label", m.nombre + ", " + jugadores + " jugadores");
  ficha.disabled = m.estado !== "disponible";
  ficha.setAttribute("aria-pressed", String(activo));
  if (activo) ficha.append(el("b", { "aria-hidden": "true" }, "✓"));
  ficha.onclick = accion;
  return ficha;
}

export function selectorSala(raiz, elegir) {
  let cambiando = false, clave;
  return function pintar(modos, elegido, anfitrion, n) {
    if (!anfitrion || !elegido) cambiando = false;
    const lista = anfitrion && (!elegido || cambiando);
    // Conservar los SVG y el foco al recibir reacciones, ajustes o cambios de presencia.
    const nueva = [anfitrion, elegido?.id, lista, ...modos.map(m => avisoGrupo(m, n))].join("/");
    if (clave === nueva) return;
    clave = nueva;
    const titulo = el("h2", {}, lista || !elegido ? "¿Qué jugamos?" : "Juego elegido");
    const cabecera = el("div", { class: "titulo-sala" }, titulo);
    raiz.replaceChildren(cabecera);
    if (anfitrion && elegido) {
      const cambiar = el("button", { type: "button", "aria-expanded": String(cambiando) },
        icon(cambiando ? "cerrar" : "cambiar"), cambiando ? "Cerrar" : "Cambiar juego");
      cambiar.onclick = () => {
        cambiando = !cambiando;
        pintar(modos, elegido, anfitrion, n);
        raiz.querySelector(cambiando ? "[aria-pressed=true]" : ".titulo-sala button")?.focus({preventScroll:true});
      };
      cabecera.append(cambiar);
    }
    if (lista) {
      if (!elegido && n < 2) cabecera.append(el("small", {}, "Falta 1 jugador"));
      const filas = el("div", { class: "cat-grid sala-grid" });
      for (const m of modos) {
        const activo = m.id === elegido?.id;
        filas.append(cartel(m, n, () => {
          cambiando = false;
          if (activo) pintar(modos, elegido, anfitrion, n);
          else elegir(m.id);
        }, activo));
      }
      raiz.append(filas);
    } else if (elegido) {
      raiz.append(cartel(elegido, n));
    } else {
      raiz.append(el("p", { class: "espera-juego" }, icon("play"), "El anfitrión está eligiendo juego…"));
    }
  };
}
