import { marcador, celebrar } from "./marcador.js?v=14.1.0";
import { el, conSvg } from "./dom.js?v=14.1.0";
import { svg } from "./characters.js?v=14.1.0";
import { ir, regresar } from "./navigation.js?v=14.1.0";
import { crear, mover, pantalla } from "./mesa.js?v=14.1.0";
import { mazoPartida, registrarOrden } from "./content-manager.js?v=14.1.0";
import { opciones, selectorAjustes } from "./ajustes-partida.js?v=14.1.0";

function boton(label, fn, clase = "play") {
  const b = el("button", { class: "btn " + clase, type: "button" }, label);
  b.onclick = fn;
  return b;
}
export function interfaz(
  app,
  modo,
  contexto,
  local,
  enviar,
  salir,
  personajes,
) {
  const box = el("section", {
    class: "tarjeta ancho mesa",
    style: "--mesa:" + modo.color,
  });
  app.replaceChildren(box);
  let reloj,
    actual,
    abierto = false;
  const esconder = () => {
    if (document.hidden && actual?.privado) {
      abierto = false;
      render(actual);
    }
  };
  document.addEventListener("visibilitychange", esconder);
  contexto.alSalir(() => {
    clearInterval(reloj);
    document.removeEventListener("visibilitychange", esconder);
  });
  function render(v) {
    if (!contexto.vigente()) return;
    clearInterval(reloj);
    if (actual?.rev !== v.rev) {
      abierto = !!v.clock && !document.hidden;
      window.scrollTo(0, 0);
      window.fiestaSound?.play(
        v.fin ? "final" : v.title.startsWith("¡Boom") ? "dado" : "turno",
      );
    }
    const estreno = v.fin && !actual?.fin;
    actual = v;
    const volver = boton(
      v.fin ? (local ? "Jugar otra vez" : "Volver") : "Salir de la partida",
      () => {
        if (
          v.fin ||
          confirm(
            local
              ? "¿Terminar esta partida?"
              : "¿Salir de la partida? Si eres anfitrión, todos volverán a la sala.",
          )
        )
          salir(v.fin);
      },
      "sec",
    );
    const face = local ? personajes?.[v.turn] : personajes?.[v.name];
    const top = el(
      "div",
      { class: "barra-turno" },
      el("strong", {}, modo.nombre),
      el(
        "span",
        { class: "chip suave" },
        v.fin ? "Final" : v.actor && !local ? "Tu turno" : v.name,
      ),
    );
    if (face && !v.fin)
      top.lastChild.prepend(
        conSvg("span", { class: "turn-avatar" }, svg(face, v.name)),
      );
    box.replaceChildren(top);
    if (v.privado && v.actor && !abierto) {
      box.append(
        el("h1", {}, local ? "Pásale el celular a " + v.name : "Solo para ti"),
      );
      if (face)
        box.append(
          conSvg("div", { class: "retrato-turno" }, svg(face, v.name)),
        );
      box.append(
        el("p", {}, "Que nadie más mire la pantalla."),
        boton("Ver en privado", () => {
          abierto = true;
          render(v);
        }),
        volver,
      );
      return;
    }
    const tarjeta = el(
      "section",
      { class: "mesa-carta" },
      el("h1", {}, v.title),
    );
    if (modo.ilustracion && (!v.privado || !v.actor) && !v.clock)
      tarjeta.prepend(
        conSvg(
          "div",
          {
            class:
              "mesa-arte" +
              (modo.id === "bomba-de-palabras" && !v.fin ? " mecha" : ""),
          },
          modo.ilustracion,
        ),
      );
    if (v.fin) {
      tarjeta.classList.add("gran-final");
      tarjeta.prepend(el("small", {}, "FIN DE PARTIDA"));
      if (estreno) box.append(celebrar());
    }
    if (v.prohibidas)
      tarjeta.append(
        el(
          "div",
          { class: "vetos" },
          el("strong", {}, "NO DIGAS"),
          ...v.prohibidas.map((t) => el("span", {}, t)),
        ),
      );
    if (v.note) tarjeta.append(el("p", {}, v.note));
    if (v.clock) {
      const contador = el("strong", { class: "chip suave" });
      const tick = () =>
        (contador.textContent =
          Math.max(0, Math.ceil((v.clock - Date.now()) / 1000)) + " s");
      tick();
      reloj = setInterval(tick, 250);
      tarjeta.prepend(contador);
    }
    box.dataset.fase = v.fase;
    box.append(tarjeta);
    const tablero = v.panel && marcador(v, personajes, local);
    if (tablero && v.fase !== "bomba" && !v.clock) box.append(tablero);
    const aviso = el("small", { role: "status" });
    const campo =
      v.campo &&
      el("input", {
        maxlength: 80,
        placeholder: v.campo,
        "aria-label": v.campo,
        autocomplete: "off",
      });
    const acciones = el("div", { class: "mesa-acciones" });
    let ocupado = false;
    const pulsar = async (a) => {
      if (ocupado || actual !== v) return;
      if (!a && campo && !campo.value.trim()) {
        campo.focus();
        return;
      }
      ocupado = true;
      try {
        const err = await enviar(v.rev, a, campo?.value || "");
        if (err) aviso.textContent = err;
      } catch {
        aviso.textContent = "No se pudo enviar. Intenta otra vez.";
      } finally {
        ocupado = false;
      }
    };
    if (campo) {
      campo.onkeydown = (e) => {
        if (e.key === "Enter") pulsar(0);
      };
      box.append(campo);
    }
    if (!v.actor && !v.fin)
      box.append(el("p", {}, "Esperando a " + v.name + "…"));
    v.buttons?.forEach((label, a) =>
      acciones.append(boton(label, () => pulsar(a), a ? "sec" : "play")),
    );
    box.append(acciones, aviso);
    if (tablero && (v.fase === "bomba" || v.clock)) box.append(tablero);
    if (v.fin && local)
      box.append(boton("Volver al menú", () => ir("menu"), "sec"));
    box.append(volver);
  }
  return render;
}
export async function localMesa(
  app,
  modo,
  grupo,
  items,
  ajustes,
  contexto,
  desdeGuia,
) {
  const j = (await import("../" + modo.modulo + "?v=14.1.0")).default;
  if (!contexto.vigente()) return;
  let config = opciones(),
    s,
    timer;
  const salir = () =>
    regresar(
      desdeGuia ? "local-jugadores" : "catalogo",
      desdeGuia ? { juegoGuia: modo.id } : { modalidad: "local" },
    );
  contexto.alSalir(() => clearTimeout(timer));
  function preparar() {
    clearTimeout(timer);
    const caja = el(
      "section",
      { class: "tarjeta mesa" },
      boton("← Volver", salir, "sec"),
      el("h1", {}, modo.nombre),
      el("p", {}, modo.guia.objetivo),
      el(
        "strong",
        {},
        modo.guia.jugadores + " jugadores · " + modo.guia.tiempo,
      ),
    );
    app.replaceChildren(caja);
    if (grupo.length < modo.min || grupo.length > modo.max) {
      caja.append(
        el("p", {}, "Son " + grupo.length + ". Ajusten el grupo para jugar."),
        boton("Cambiar jugadores", () =>
          ir("local-jugadores", { juegoGuia: modo.id }),
        ),
      );
      return;
    }
    caja.append(
      selectorAjustes(ajustes, config, true, (o) => {
        config = o;
        preparar();
      }),
      boton("Empezar", iniciar),
    );
  }
  function iniciar() {
    s = crear(
      modo,
      grupo.map((p) => p.nombre),
      mazoPartida(items, {
        ...config,
        jugadores: grupo.length,
        modalidad: "local",
      }),
      false,
    );
    const ver = interfaz(
      app,
      modo,
      contexto,
      true,
      paso,
      (fin) => {
        clearTimeout(timer);
        if (fin) preparar();
        else ir("menu");
      },
      grupo.map((j) => j.personaje),
    );
    function paso(rev, a, t) {
      const next = mover(j, s, s.i, rev, a, t);
      if (!next || typeof next === "string") return next;
      s = next;
      clearTimeout(timer);
      if (s.end)
        timer = setTimeout(
          () => paso(s.rev, -1),
          Math.max(0, s.end - Date.now()) + 10,
        );
      if (s.phase !== "fin") registrarOrden([s.deck[s.pos % s.deck.length]]);
      ver(pantalla(j, s));
    }
    ver(pantalla(j, s));
  }
  preparar();
}
