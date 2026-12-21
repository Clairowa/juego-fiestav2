import { alarma } from "./ciclo.js?v=19.8.1";
import { el, conSvg } from "./dom.js?v=19.8.1";
import { svg } from "./characters.js?v=19.8.1";

import { retrato } from "./marcador.js?v=19.8.1";
import { expresion, modes } from "./figuras.js?v=19.8.1";

const gestos = ["laugh","shock","cool","fear","win","sus","sad","win","sus","wave","shock","cool"];
const arte = [
  [
    "Payaso",
    "#ff859c",
    "M10 18Q4 4 17 10Q24 2 31 10Q44 4 38 18Q45 38 24 42Q3 38 10 18Z",
    '<circle cx="24" cy="25" r="6" fill="#ff4433"/><path d="M15 32Q24 40 33 32M15 17h2m14 0h2"/>',
  ],
  [
    "Sirena",
    "#ff494d",
    "M9 35L12 19Q24 3 36 19L39 35Z",
    '<path d="M6 35H42V41H6Z" fill="#80daff"/><path d="M24 4v4M5 11l4 4m34-4-4 4"/><path d="M18 21l-1 8" stroke="white"/>',
  ],
  [
    "Fuego",
    "#ff7136",
    "M24 44Q2 43 9 18L15 23Q13 14 25 3L32 20L38 14Q50 42 24 44Z",
    '<path fill="#ffe44d" d="M24 43Q11 39 24 24Q37 39 24 43Z"/>',
  ],
  [
    "Calavera",
    "#fffaf1",
    "M15 33C-2 27 6 5 24 5S50 27 33 33V42H15Z",
    '<g fill="#201937"><circle cx="16" cy="22" r="4"/><circle cx="32" cy="22" r="4"/></g><path d="M21 42v-6m6 6v-6"/>',
  ],
  [
    "Aplausos",
    "#ffcb37",
    "M5 23L16 29L15 13Q18 8 21 13L23 23V8Q26 4 29 9L30 22L34 12Q40 10 39 17L37 25Q45 19 42 29L35 42H17Z",
    '<path d="M5 7l5 6M3 17l6 1m31-10 4-4"/>',
  ],
  [
    "Mentira",
    "#61ecd5",
    "M4 34A20 20 0 0 1 44 34Z",
    '<path d="M24 33L35 18M10 26l3 1m10-10v4"/><circle cx="24" cy="33" r="4" fill="#ff495b"/>',
  ],
  [
    "Tomatazo",
    "#ff5949",
    "M24 13C46 4 54 42 24 43S2 4 24 13Z",
    '<path fill="#82dc56" d="M23 12L20 4L27 11L37 8L31 15L36 20L24 17L14 21L17 14L10 9Z"/>',
  ],
  [
    "Corona",
    "#ffce32",
    "M9 39L4 12L16 22L24 5L32 22L44 12L39 39Z",
    '<path d="M10 33H38"/><circle cx="24" cy="25" r="3" fill="#ff607b"/>',
  ],
  [
    "Chisme",
    "#fff",
    "M5 8H43V33H26L13 43V33H5Z",
    '<path d="M11 21H13M23 21H25M35 21H37" stroke-width="5"/>',
  ],
  [
    "Corazón",
    "#ff608a",
    "M24 42L6 23C-3 5 18 2 24 14C30 2 51 5 42 23Z",
    '<path d="M10 17l4-4" stroke="white"/>',
  ],
  [
    "Bandera roja",
    "#ff4747",
    "M11 7Q20 1 29 8L43 7L38 26Q29 31 21 24L11 25Z",
    '<path d="M10 5V43"/>',
  ],
  [
    "Cine",
    "#aa96ff",
    "M5 19L42 7L44 16L6 27H43V42H6Z",
    '<path d="M13 17l6 6m5-10 6 7m5-10 5 6M15 34H34"/>',
  ],
];
export function recuento(votos, activos, ahora) {
  const meta = Math.floor(activos.length / 2) + 1;
  const cuenta = arte.map(() => 0);
  for (const id of activos) {
    const v = votos.get(id);
    if (v && ahora - v.at < 8000 && v.at <= ahora + 1500 && arte[v.icon])
      cuenta[v.icon]++;
  }
  return {
    meta,
    cuenta,
    ganador: activos.length < 2 ? -1 : cuenta.findIndex((n) => n >= meta),
  };
}
export function icono(i) {
  const [, color, d, extra] = arte[i];
  return conSvg(
    "div",
    { "aria-hidden": "true" },
    `<svg viewBox="0 0 48 48" stroke="#17172f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><path fill="${color}" d="${d}"/>${extra}</svg>`,
  );
}

export function instalar({
  barra,
  botones,
  aviso,
  capa,
  canal,
  contexto,
  boton,
}) {
  let frases,
    lista = [],
    fase,
    nivel = 1,
    ahora = Date.now,
    bloqueo = 0,
    ultima = 0,
    fin = false,
    desde = 0;
  const votos = new Map();
  const caducidad = alarma(() => ahora());
  function vencer() {
    const t = ahora();
    for (const [id, v] of votos) if (t - v.at >= 8000) votos.delete(id);
    pintar();
  }
  fetch("data/content/reacciones.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((d) => (frases = d))
    .catch(() => {});
  const mas = el("dialog", {
    class: "secreto elenco",
    "aria-label": "Reacciones",
  });
  const gente = el("div", { class: "firmas" });
  const estado = el("button", { type: "button", class: "suma", hidden: true });
  const show = el("div", { class: "estallido", role: "status", hidden: true });
  const activos = () =>
    lista.filter((j) => j.online !== false).map((j) => j.id);
  let elegido;
  function pintar() {
    caducidad.parar();
    if (votos.size && !fin)
      caducidad.hasta(
        Math.min(...Array.from(votos.values(), (v) => v.at)) + 8000,
        vencer,
      );
    const { meta, cuenta } = recuento(votos, activos(), ahora());
    const n = Math.max(...cuenta),
      i = cuenta.indexOf(n);
    estado.hidden = !n;
    if (n) {
      estado.textContent =
        arte[i][0] +
        " · " +
        n +
        "/" +
        meta +
        (n === meta - 1 ? " · ¡Falta uno!" : " · Súmate");
      estado.onclick = () => elegir(i);
    }
    for (const b of gente.children)
      b.setAttribute(
        "aria-pressed",
        String(
          votos.get(b.dataset.id)?.icon === elegido &&
            ahora() - votos.get(b.dataset.id).at < 8000,
        ),
      );
  }
  // Cada efecto tiene un dueño. Al reemplazarlo o cambiar de fase se cancela su cierre.
  const cierres = new Map();
  function cancelar(nodo) {
    clearTimeout(cierres.get(nodo));
    cierres.delete(nodo);
  }
  function despues(nodo, ms, cerrar) {
    cancelar(nodo);
    cierres.set(nodo, setTimeout(() => {
      cierres.delete(nodo);
      cerrar();
    }, ms));
  }
  function limpiarEfectos() {
    for (const nodo of cierres.keys()) cancelar(nodo);
  }
  function recibir(icon, nombre, id, at) {
    const t = ahora(),
      j = lista.find((x) => x.id === id && x.online !== false);
    if (
      fin ||
      barra.hidden ||
      !j ||
      !arte[icon] ||
      at < desde ||
      at < bloqueo ||
      t - at >= 8000 ||
      at <= (votos.get(id)?.at ?? 0)
    )
      return;
    votos.set(id, { icon, at });
    const { ganador } = recuento(votos, activos(), t);
    if (ganador >= 0) {
      for (const nodo of capa.children) cancelar(nodo);
      bloqueo = at + 4000;
      votos.clear();
      gente.replaceChildren();
      capa.replaceChildren();
      mas.close();
      if (!document.hidden) {
        const textos = frases?.[ganador]?.[nivel - 1]?.split("|") || [
          arte[ganador][0],
        ];
        const texto =
          textos[
            [...fase].reduce((a, b) => a + b.charCodeAt(0), ganador) %
              textos.length
          ];
        show.dataset.icon = ganador;
        // Reacciona todo el grupo activo, sin identificar quién votó qué.
        const coro = el("div",{class:"coro","aria-hidden":"true"});
        for (const persona of lista) {
          if (persona.online === false || !persona.personaje) continue;
          const cara = retrato(persona.personaje, persona.name, gestos[ganador], "eco");
          cara.style.setProperty("--demora",coro.childElementCount*35+"ms");
          coro.append(cara);
        }
        show.replaceChildren(icono(ganador), el("strong", {}, texto), coro);
        show.hidden = false;
        window.fiestaSound?.play("combo" + ganador);
        despues(show, 2300, () => { show.hidden = true; show.replaceChildren(); });
      }
    } else if (!document.hidden) {
      const g = el("span", {}, icono(icon), el("small", {}, nombre));
      if (j.personaje) g.prepend(conSvg("div", {}, svg(expresion(j.personaje,modes.findIndex(m=>m[0]===gestos[icon])), j.name)));
      if (capa.childElementCount >= 3) {
        cancelar(capa.firstChild);
        capa.firstChild.remove();
      }
      capa.append(g);
      despues(g, 1600, () => g.remove());
      window.fiestaSound?.play("reaccion");
    }
    pintar();
  }
  const conexion = canal?.(
    recibir,
    () => (aviso.textContent = "No se pudo conectar con las reacciones."),
    true,
  );
  function elegir(i) {
    mas.close();
    if (ahora() < bloqueo) {
      aviso.textContent = "Espera un momento para volver a reaccionar.";
      despues(aviso, 1200, () => (aviso.textContent = ""));
      return;
    }
    if (conexion) {
      if (Date.now() - ultima < 1250) return;
      ultima = Date.now();
      aviso.textContent = "";
      conexion
        .enviar(i)
        .catch(
          () =>
            (aviso.textContent =
              i >= 5
                ? "No se pudo enviar. Comprueba las reglas de Firebase o usa las cinco principales."
                : "No se pudo enviar la reacción."),
        );
      return;
    }
    elegido = i;
    gente.replaceChildren(
      el("strong", {}, arte[i][0] + " · Toca tu nombre"),
      ...lista.map((j) => {
        const b = boton(j.name, () => {
          if (
            votos.get(j.id)?.icon !== i ||
            ahora() - votos.get(j.id).at >= 8000
          )
            recibir(i, j.name, j.id, ahora());
        });
        b.dataset.id = j.id;
        return b;
      }),
      boton("Cerrar", () => gente.replaceChildren()),
    );
    pintar();
    gente.scrollIntoView({ block: "nearest" });
  }
  const crear = (i) => {
    const b = boton("", () => elegir(i));
    b.setAttribute("aria-label", arte[i][0]);
    b.append(icono(i));
    return b;
  };
  const ampliar = boton("+", () => {
    if (canal) return mas.showModal();
    if (mas.open) return mas.close();
    // En un solo celular, la galería comparte espacio con los controles de ronda.
    gente.replaceChildren();
    mas.show();
    ampliar.setAttribute("aria-expanded", "true");
    mas.scrollIntoView({ block: "nearest" });
  });
  if (!canal) {
    mas.classList.add("elenco-local");
    ampliar.setAttribute("aria-expanded", "false");
    mas.addEventListener("close", () => ampliar.setAttribute("aria-expanded", String(mas.open)));
  }
  botones.append(
    ...[1, 0, 2, 3, 4].map(crear),
    ampliar,
  );
  botones.lastChild.setAttribute("aria-label", "Más reacciones");
  mas.append(
    el("h2", {}, "Reacciones"),
    el(
      "div",
      { class: "galeria" },
      ...arte.map(([nombre], i) => {
        const b = crear(i);
        b.append(nombre);
        return b;
      }),
    ),
    boton("Cerrar", () => mas.close()),
  );
  barra.append(mas, gente, estado, show);
  contexto.alSalir(() => {
    fin = true;
    limpiarEfectos();
    caducidad.parar();
    conexion?.cerrar();
    mas.close();
  });
  return (f, intensidad) => {
    lista = f.jugadores;
    ahora = f.ahora;
    nivel = [2, 3].includes(intensidad) ? intensidad : 1;
    const clave = [f.q, f.fase, f.item?.id, ...activos().sort()].join("-");
    if (fase !== clave) {
      limpiarEfectos();
      if (!canal) bloqueo = 0;
      fase = clave;
      desde = ahora() - 150;
      votos.clear();
      gente.replaceChildren();
      mas.close();
      show.hidden = true;
      show.replaceChildren();
      capa.replaceChildren();
      aviso.textContent = "";
    }
    pintar();
  };
}
