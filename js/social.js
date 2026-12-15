import { instalar } from "./reacciones.js?v=14.3.0";
import { el } from "./dom.js?v=14.3.0";

const reacciones = ["😂", "😱", "🔥", "💀", "👏"];
let carga;
const cargar = () =>
  (carga ??= fetch("data/content/misiones.json", { cache: "no-cache" })
    .then((r) => r.json())
    .catch((err) => {
      carga = null;
      throw err;
    }));

export function barraSocial({ juego, contexto, canal }) {
  const barra = el("div", {
    class: "social",
    "aria-label": "Extras de partida",
  });
  const aviso = el("small", { class: "social-nota" });
  const capa = el("div", { class: "globos", "aria-live": "polite" });
  const panel = el("dialog", {
    class: "secreto",
    "aria-label": "Misión secreta",
  });
  const botones = el("div", { class: "gestos" });
  const boton = (texto, fn) => {
    const b = el("button", { type: "button" }, texto);
    b.onclick = fn;
    return b;
  };
  let jugadores = [],
    clave,
    mazo,
    mapa = {},
    pausa = 0,
    cerrado = false;
  const limpiar = () => {
    panel.close();
    panel.replaceChildren();
  };
  panel.addEventListener("cancel", limpiar);
  const ocultar = () => {
    if (document.hidden) limpiar();
  };
  document.addEventListener("visibilitychange", ocultar);
  function guardar() {
    if (clave)
      try {
        sessionStorage.setItem("fp-mision", JSON.stringify({ clave, mapa }));
      } catch {}
  }
  function abrir(j) {
    const tarea = (mapa[j.id] ??= { texto: mazo.pop(), hecha: false });
    guardar();
    window.fiestaSound?.play("mision");
    const mostrar = () => {
      panel.replaceChildren(
        el("strong", {}, "MISIÓN SECRETA"),
        el("h2", {}, j.name),
        el("p", {}, tarea.texto),
        boton(tarea.hecha ? "✓ Cumplida" : "La cumplí", () => {
          tarea.hecha = !tarea.hecha;
          guardar();
          mostrar();
          if (tarea.hecha) window.fiestaSound?.play("resultado");
        }),
        boton("Ocultar", limpiar),
      );
    };
    panel.replaceChildren(
      el("h2", {}, canal ? "Solo para ti" : "Pásale el celular a " + j.name),
      el("p", {}, "Opcional, sin puntos. Cuéntala al final si quieres."),
      boton("Ver mi misión", mostrar),
      boton("Cerrar", limpiar),
    );
    if (!panel.open) panel.showModal();
  }
  const mision = boton("✦ Misión", async () => {
    try {
      const datos = await cargar();
      if (cerrado || !jugadores.length || barra.hidden) return;
      if (!mazo) {
        const barajar = (lista) => {
          const a = [...lista];
          for (let i = a.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [a[i], a[k]] = [a[k], a[i]];
          }
          return a;
        };
        mazo = barajar([...datos.grupo, ...datos[juego]]);
        mazo.push(
          ...mazo.splice(
            mazo.findIndex((t) => datos[juego].includes(t)),
            1,
          ),
        );
      }
      if (canal) return abrir(jugadores[0]);
      panel.replaceChildren(
        el("h2", {}, "¿Quién mira?"),
        ...jugadores.map((j) => boton(j.name, () => abrir(j))),
        boton("Cerrar", limpiar),
      );
      panel.showModal();
    } catch {
      aviso.textContent = "Vuelve a intentar abrir tu misión.";
    }
  });
  function animar(indice, nombre) {
    if (cerrado || barra.hidden || !reacciones[indice] || document.hidden)
      return;
    const globo = el("span", {}, reacciones[indice], el("small", {}, nombre));
    if (capa.childElementCount >= 4) capa.firstChild.remove();
    capa.append(globo);
    setTimeout(() => globo.remove(), 1600);
    window.fiestaSound?.play("reaccion");
  }
  let compartir;
  const local = () => {
    if (cerrado) return;
    aviso.textContent = "Reacciones solo en este celular";
    compartir = null;
  };
  const colectiva =
    juego !== "fiesta-cards" &&
    instalar({ barra, botones, aviso, capa, canal, contexto, boton });
  if (!colectiva && canal) compartir = canal(animar, local);
  if (!colectiva)
    reacciones.forEach((icono, i) => {
      const b = boton(icono, () => {
        if (Date.now() < pausa) return;
        pausa = Date.now() + 1250;
        animar(i, canal ? "Tú" : "");
        compartir?.enviar(i).catch(local);
      });
      b.setAttribute(
        "aria-label",
        ["Risa", "Sorpresa", "Fuego", "Me muero", "Aplausos"][i],
      );
      botones.append(b);
    });
  if(!colectiva) barra.append(mision);
  barra.append(botones, aviso, capa, panel);
  barra.hidden = true;
  const conexion = compartir;
  contexto.alSalir(() => {
    cerrado = true;
    conexion?.cerrar();
    limpiar();
    document.removeEventListener("visibilitychange", ocultar);
  });
  return {
    barra,
    colectiva,
    actualizar(lista, id, reiniciar = false) {
      barra.hidden = !lista.length;
      if (barra.hidden || reiniciar || id !== clave) limpiar();
      if (reiniciar || id !== clave) {
        clave = id;
        mapa = {};
        mazo = null;
        if (id)
          try {
            const previa = JSON.parse(sessionStorage.getItem("fp-mision"));
            if (previa?.clave === id) mapa = previa.mapa;
          } catch {}
      }
      jugadores = lista;
    },
  };
}
