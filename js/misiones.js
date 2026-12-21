import { insignia } from "./insignias.js?v=19.7.0";
import { celebrar, retrato } from "./marcador.js?v=19.7.0";
import { el } from "./dom.js?v=19.7.0";
import { leer, planDePartida } from "./sorteo.js?v=19.7.0";
// La carta se registra al instante. El anuncio espera una pausa sin votación ni evento.
export function pausaParaLogro(f, evento, turnos) {
  if (f.fase === "final") return true;
  if (evento || f.dado || (f.defensa && f.defensa > f.ahora())) return false;
  return f.fase === "resultados" || f.modalidad === "local" || turnos;
}

export function destinatarios(jugadores, autor) {
  return jugadores.filter(j => j.id !== autor && j.online !== false);
}

export async function publicarCarta(canal, carta, destino) {
  const valor = {codigo:carta.codigo, destino};
  try {
    await canal.cumplir(carta.key, valor);
    return valor;
  } catch (e) {
    // Las reglas anteriores solo aceptan el código. El grupo elige en voz alta.
    if (!/permission[_ ]denied/i.test(e.code || e.message)) throw e;
    await canal.cumplir(carta.key, carta.codigo);
    return carta.codigo;
  }
}

export function crearMisiones({ canal, contexto, turnos }) {
  const zona = el("div", { class: "misiones" });
  const entrada = el("div", { class: "buzon" });
  const panel = el("dialog", {
    class: "secreto privado",
    "aria-label": "Mensaje privado",
  });
  const registro = el(
    "details",
    { hidden: true },
    el("summary", {}, "Cartas jugadas"),
  );
  const fiesta = el("dialog", {
    class: "logro",
    "aria-label": "Juego sucio",
  });
  const anuncios = [];
  zona.append(entrada, panel, fiesta, registro);
  const b = (t, fn) => {
    const n = el("button", { type: "button" }, t);
    n.onclick = fn;
    return n;
  };
  let f,
    r,
    total,
    nivel,
    datos,
    plan,
    lote,
    hist = {},
    vistos = {},
    cola = [],
    actual,
    off,
    pausa = false,
    fin = false,
    preparando = false,
    ultimo = 0,
    fallo = false;
  const pendientes = new Set();
  const cerrar = () => {
    panel.close();
    panel.replaceChildren();
    actual = null;
  };
  const ocultar = () => {
    if (document.hidden) cerrar();
    else presentar();
  };
  document.addEventListener("visibilitychange", ocultar);
  panel.oncancel = cerrar;
  panel.onclose = presentar;
  contexto.alSalir(() => {
    fin = true;
    off?.();
    cerrar();
    fiesta.close();
    document.removeEventListener("visibilitychange", ocultar);
  });
  function guardar() {
    if (canal)
      try {
        sessionStorage.setItem(
          "fp-ruleta-" + f.yo,
          JSON.stringify({ lote, hist }),
        );
      } catch {}
  }
  function encontrar(id) {
    for (const [key, c] of Object.entries(plan?.[id] || {})) {
      const m = leer(c, datos, nivel);
      if (
        m &&
        m.inicio <= r &&
        r <= m.fin &&
        !vistos[id]?.[key] &&
        !pendientes.has(id + ":" + key)
      )
        return { ...m, key, id };
    }
  }
  function listo() {
    const visto = anuncios.shift();
    if (visto) {
      hist[visto.id] = "leida";
      guardar();
    }
    fiesta.close();
    presentar();
  }
  fiesta.oncancel = (e) => {
    e.preventDefault();
    listo();
  };
  function presentar() {
    if (fin || !pausa || document.hidden || panel.open || fiesta.open || !anuncios.length)
      return;
    const { j, m, destino } = anuncios[0];
    fiesta.dataset.tipo = m.tipo;
    fiesta.replaceChildren(
      celebrar(),
      el("small", {}, "⚡ JUEGO SUCIO"),
      retrato(j.personaje, j.name),
      ...(destino ? [el("b", {}, " → "), retrato(destino.personaje, destino.name, "fear")] : []),
      el("h2", {}, destino ? j.name + " eligió a " + destino.name : j.name + " elige en voz alta"),
      el("strong", { class: "rareza" }, m.rareza),
      el(
        "section",
        { class: "premio-publico" },
        el("b", {class:"poder-icono"}, insignia(m.rareza), m.reto),
      ),
      el("small", {}, "Puedes pasar sin penalización."),
      b("Listo", listo),
    );
    fiesta.showModal();
    fiesta.scrollTop = 0;
    window.fiestaSound?.play("final");
  }
  function anunciar(id, key, c) {
    const m = leer(c?.codigo ?? c, datos, nivel),
      destino = f.jugadores.find(x => x.id === c?.destino),
      j = f.jugadores.find((x) => x.id === id);
    if (!m || !j || vistos[id]?.[key]) return;
    (vistos[id] ??= {})[key] = c;
    registro.hidden = false;
    const titulo = j.name + (destino ? " → " + destino.name : "") + " · " + m.rareza;
    registro.append(
      el(
        "section",
        {},
        el("strong", {}, titulo),
        el("b", {class:"poder-icono"}, insignia(m.rareza), m.reto),
      ),
    );
    const recibo = "logro:" + id + ":" + key;
    if (hist[recibo] !== "leida") {
      anuncios.push({ j, m, destino, id: recibo });
      presentar();
    }
  }
  function siguiente() {
    cerrar();
    cola.shift();
    if (cola.length) pasar(cola[0]);
    else refrescar();
  }
  function pasar(j) {
    cerrar();
    actual = j;
    panel.replaceChildren(
      el("small", {}, "MENSAJE PRIVADO"),
      el("h2", {}, "Pásale el celular a " + j.name),
      b("Soy " + j.name, () => abrir(j)),
      b("Más tarde", cerrar),
    );
    panel.showModal();
  }
  function abrir(j) {
    actual = j;
    const m = encontrar(j.id);
    const salir = () => (cola.length ? siguiente() : cerrar());
    const mostrar = () => {
      if (actual !== j) return;
      if (!m) {
        panel.replaceChildren(el("h2", {}, "Tu coartada"),
          el("p", {}, datos.distracciones[(f.jugadores.indexOf(j) + r) % datos.distracciones.length]),
          b("Ocultar", salir));
        return;
      }
      panel.replaceChildren(
        el("small", {}, "⚡ JUEGO SUCIO · " + m.rareza),
        el("h2", {class:"consigna-privada"}, m.reto.split(" · ")[0]),
        el("p", {class:"beneficio poder-icono","data-tipo":m.tipo}, insignia(m.rareza), m.reto.split(" · ")[1]),
        el("small", {}, "Hasta la ronda " + m.fin + ". Quien reciba la carta puede pasar."),
        b("Elegir a alguien", elegir), b("Guardar para después", salir));
    };
    function elegir() {
      const opciones = el("div", {class:"destinos"});
      for (const otro of destinatarios(f.jugadores, j.id)) {
        const opcion = b(otro.name, () => {
          panel.replaceChildren(el("h2", {}, "¿Usar contra " + otro.name + "?"),
            el("p", {}, m.reto), b("Jugar carta", () => jugar(otro)), b("Volver", elegir));
        });
        opcion.prepend(retrato(otro.personaje, otro.name));
        opciones.append(opcion);
      }
      if (!opciones.childElementCount) opciones.append(el("p", {}, "Espera a que vuelva alguien."));
      panel.replaceChildren(el("h2", {}, "¿A quién eliges?"), opciones, b("Volver", mostrar));
    }
    async function jugar(otro) {
      if (pendientes.has(j.id + ":" + m.key) || !encontrar(j.id) || actual !== j) return;
      let valor = {codigo:m.codigo, destino:otro.id};
      pendientes.add(j.id + ":" + m.key);
      try {
        if (canal) {
          panel.replaceChildren(el("p", {}, "Enviando la carta…"), b("Cerrar", cerrar));
          valor = await publicarCarta(canal, m, otro.id);
        }
        if (fin) return;
        anunciar(j.id, m.key, valor);
        if (actual === j) { cola = []; salir(); }
      } catch {
        if (!fin && actual === j) panel.replaceChildren(
          el("p", {}, "No se pudo jugar la carta. Revisa la conexión y los permisos de la sala."),
          b("Volver", mostrar), b("Cerrar", cerrar));
      } finally {
        pendientes.delete(j.id + ":" + m.key);
        if (!fin) refrescar();
      }
    }
    mostrar();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  function refrescar() {
    entrada.replaceChildren();
    if (fin || f.fase === "final" || total < 2) return;
    if (fallo) {
      entrada.textContent = "Juego sucio no disponible. La partida continúa.";
      return;
    }
    if (!plan || !datos) return;
    if (canal) {
      const m = encontrar(f.yo);
      if (m)
        entrada.append(
          b(
            "⚡ Mi carta · hasta la ronda " + m.fin,
            () => abrir(f.jugadores.find((j) => j.id === f.yo)),
          ),
        );
    } else {
      if (f.fase === "pregunta" && r !== ultimo && f.jugadores.some((j) => plan[j.id]?.["m" + r])) {
        ultimo = r;
        cola = [...f.jugadores];
        // El buzón se abre al tocarlo, nunca tapa la pregunta.
      }
      if (ultimo && (cola.length || f.jugadores.some(j => encontrar(j.id))))
        entrada.append(
          b(cola.length ? "⚡ Juego sucio · Ver mensajes" : "Mensajes privados", () => {
            if (cola.length) return pasar(cola[0]);
            panel.replaceChildren(
              el("h2", {}, "¿Quién mira?"),
              ...f.jugadores.map((j) => b(j.name, () => pasar(j))),
              b("Cerrar", cerrar),
            );
            panel.showModal();
          }),
        );
    }
  }
  async function preparar() {
    preparando = true;
    try {
      if (!canal) {
        plan = planDePartida(f.jugadores.map(j => j.id), total);
        if (!Object.values(plan).some(agenda => Object.keys(agenda).length)) return;
      }
      datos ??= await fetch("data/content/ruleta.json?v=19.7.0", {
        cache: "no-cache",
      }).then((res) => res.json());
      if (fin) return;
      if (canal) {
        const propio = await canal.privado();
        if (fin) return;
        if (!propio || propio.primera !== f.sala.meta.order[0]) throw Error();
        lote = propio.lote;
        plan = { [f.yo]: propio.agenda || {} };
        try {
          const previo = JSON.parse(
            sessionStorage.getItem("fp-ruleta-" + f.yo),
          );
          if (previo?.lote === lote) hist = previo.hist;
        } catch {}

        off = canal.escuchar(
          (datos) => {
            if (fin) return;
            for (const [id, lista] of Object.entries(datos))
              for (const [k, c] of Object.entries(lista))
                if (id !== f.yo || !pendientes.has(id + ":" + k)) anunciar(id, k, c);

            refrescar();
          },
          () => {
            fallo = true;
            refrescar();
          },
        );
      }
    } catch {
      fallo = true;
    }
    if (!fin) refrescar();
  }
  return {
    zona,
    finConsulta() { zona.inert = false; },
    actualizar(foto, n, evento, consultaActiva = false) {
      pausa = pausaParaLogro(foto, evento, turnos);
      if (!pausa && fiesta.open) fiesta.close();
      if ((consultaActiva || foto.fase !== f?.fase) && panel.open) cerrar();
      zona.inert = consultaActiva;
      if (f?.fase === "final" && foto.fase === "pregunta" && !canal) {
        plan = null;
        preparando = fallo = false;
        ultimo = 0;
        hist = {};
        vistos = {};
        registro.hidden = true;
        registro.open = false;
        registro.replaceChildren(registro.firstChild);
        fiesta.close();
        anuncios.length = 0;
      }
      f = foto;
      nivel = n;
      const grupo = turnos ? f.grupo || f.jugadores.length : 1;
      total = Math.ceil(f.total / grupo);
      const nueva = Math.floor(f.q / grupo) + 1;
      if (nueva !== r || f.fase === "final") {
        cerrar();
        cola = [];
      }
      r = nueva;
      if (total >= 2 && !preparando) preparar();
      refrescar();
      presentar();
    },
  };
}
