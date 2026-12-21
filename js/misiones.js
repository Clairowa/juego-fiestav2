import { insignia } from "./insignias.js?v=19.8.1";
import { celebrar, retrato } from "./marcador.js?v=19.8.1";
import { el } from "./dom.js?v=19.8.1";
import { cargarCartas, leer, repartoLocal } from "./sorteo.js?v=19.8.1";
// La carta se registra al instante. El anuncio espera una pausa sin votación ni evento.
export function pausaParaLogro(f, evento, turnos) {
  if (f.fase === "final") return true;
  if (evento || f.dado || (f.defensa && f.defensa > f.ahora())) return false;
  return f.fase === "resultados" || f.modalidad === "local" || turnos;
}

export function destinatarios(jugadores, autor) {
  return jugadores.filter(j => j.id !== autor && j.online !== false);
}

export async function publicarCarta(canal, carta, destino, vigente = () => true) {
  const valor = {codigo:carta.codigo, destino};
  try {
    await canal.cumplir(carta.key, valor);
    return valor;
  } catch (e) {
    // Las reglas anteriores solo aceptan el código. El grupo elige en voz alta.
    if (!/permission[_ ]denied/i.test(e.code || e.message)) throw e;
    // Una desconexión también puede denegar la escritura. No gastar la carta
    // en el formato antiguo si el destinatario se fue o venció el turno.
    if (!vigente()) throw e;
    const conectado = await canal.disponible(destino);
    if (!conectado || !vigente()) throw e;
    await canal.cumplir(carta.key, carta.codigo);
    return carta.codigo;
  }
}

export function crearMisiones({ canal, contexto, turnos, transporte }) {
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
    local,
    actualizarDestinos,
    actual,
    off,
    pausa = false,
    fin = false,
    preparando = false,
    generacion = 0,
    fallo = false;
  const pendientes = new Set();
  const cerrar = () => {
    actualizarDestinos = null;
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
    local.cola.shift();
    if (local.cola.length) pasar(local.cola[0]);
    else refrescar();
  }
  function pasar(id) {
    const j = f.jugadores.find(x => x.id === id);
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
    const salir = () => (local?.cola.length ? siguiente() : cerrar());
    const mostrar = () => {
      if (actual !== j) return;
      actualizarDestinos = null;
      if (!m) {
        panel.replaceChildren(el("h2", {}, "Tu coartada"),
          el("p", {}, datos.distracciones[(f.jugadores.findIndex(x => x.id === j.id) + r) % datos.distracciones.length]),
          b("Ocultar", salir));
        return;
      }
      const [titulo, texto] = m.reto.split(" · ");
      panel.replaceChildren(
        el("small", {}, "⚡ JUEGO SUCIO · " + m.rareza),
        el("h2", {class:"consigna-privada"}, titulo),
        el("p", {class:"beneficio poder-icono","data-tipo":m.tipo}, insignia(m.rareza), texto),
        el("small", {}, "Hasta la ronda " + m.fin + ". Quien reciba la carta puede pasar."),
        b("Elegir a alguien", () => elegir()), b("Guardar para después", salir));
    };
    const disponible = id => destinatarios(f.jugadores, j.id).some(x => x.id === id);
    function elegir(aviso) {
      const opciones = el("div", {class:"destinos"});
      for (const otro of destinatarios(f.jugadores, j.id)) {
        const opcion = b(otro.name, () => confirmar(otro));
        opcion.prepend(retrato(otro.personaje, otro.name));
        opciones.append(opcion);
      }
      actualizarDestinos = () => elegir();
      panel.replaceChildren(el("h2", {}, "¿A quién eliges?"),
        el("div", {class:"mini-carta"}, insignia(m.rareza), m.reto.split(" · ")[0]),
        ...(aviso ? [el("p", {role:"status"}, aviso)] : []),
        opciones.childElementCount ? opciones : el("p", {}, "Espera a que alguien se conecte o guarda la carta."),
        b("Volver", mostrar));
    }
    function confirmar(otro) {
      actualizarDestinos = () => {
        if (!disponible(otro.id)) elegir(otro.name + " se desconectó. Conservas la carta.");
      };
      panel.replaceChildren(el("small", {}, "⚡ JUEGO SUCIO · " + m.rareza),
        retrato(otro.personaje, otro.name, "fear"), el("h2", {}, "¿Usar contra " + otro.name + "?"),
        el("p", {class:"beneficio", "data-tipo":m.tipo}, m.reto),
        b("Jugar carta", () => jugar(otro)), b("Volver", () => elegir()));
    }
    async function jugar(otro) {
      const clave = j.id + ":" + m.key;
      if (pendientes.has(clave) || encontrar(j.id)?.key !== m.key || actual !== j) return;
      if (!disponible(otro.id)) return elegir(otro.name + " se desconectó. Conservas la carta.");
      actualizarDestinos = null;
      let valor = {codigo:m.codigo, destino:otro.id};
      pendientes.add(clave);
      try {
        if (canal) {
          panel.replaceChildren(el("p", {}, "Enviando la carta…"), b("Cerrar", cerrar));
          valor = await publicarCarta(canal, m, otro.id, () =>
            !fin && f.fase !== "final" && r <= m.fin && disponible(otro.id));
        }
        if (fin) return;
        if (local) {
          local.jugadas.push([j.id, m.key, valor]);
          if (local.cola[0] === j.id) local.cola.shift();
        }
        anunciar(j.id, m.key, valor);
        if (actual === j) cerrar();
      } catch {
        if (fin || actual !== j) return;
        if (!disponible(otro.id)) return elegir(otro.name + " se desconectó. Conservas la carta.");
        panel.replaceChildren(
          el("p", {}, "No se pudo jugar la carta. Revisa la conexión y los permisos de la sala."),
          b("Volver", mostrar), b("Cerrar", cerrar));
      } finally {
        pendientes.delete(clave);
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
      if (local.ronda !== r) {
        local.ronda = r;
        local.cola = f.jugadores.some(j => plan[j.id]?.["m" + r]) ? f.jugadores.map(j => j.id) : [];
      }
      if (!f.jugadores.some(j => encontrar(j.id))) return;
      entrada.append(b(local.cola.length ? "⚡ Juego sucio · Ver mensajes" : "Mensajes privados", () => {
        if (local.cola.length) return pasar(local.cola[0]);
        panel.replaceChildren(
          el("h2", {}, "¿Quién mira?"),
          ...f.jugadores.map(j => b(j.name, () => pasar(j.id))),
          b("Cerrar", cerrar),
        );
        panel.showModal();
      }));
    }
  }
  async function preparar() {
    preparando = true;
    const inicio = ++generacion;
    try {
      if (!canal) {
        local = repartoLocal(transporte, f.semilla, f.jugadores.map(j => j.id), total);
        plan = local.plan;
        hist = local.leidas;
        if (!Object.values(plan).some(agenda => Object.keys(agenda).length)) return;
      }
      datos ??= await cargarCartas();
      if (fin || inicio !== generacion) return;
      if (local) for (const jugada of local.jugadas) anunciar(...jugada);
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
          if (previo?.lote === lote && previo.hist && typeof previo.hist === "object") hist = previo.hist;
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
      if (inicio !== generacion) return;
      fallo = true;
    }
    if (!fin) refrescar();
  }
  // La vista de votación puede actualizar solo la presencia para conservar el foco.
  function presencia(foto) {
    const anteriores = f?.jugadores;
    f = foto;
    if (canal && anteriores !== foto.jugadores && panel.open) actualizarDestinos?.();
  }
  return {
    zona, presencia,
    finEvento() {
      zona.inert = false;
      const previa = f;
      // Omitir una encuesta también puede avanzar a otra pregunta en el mismo toque.
      queueMicrotask(() => {
        if (fin || !f || f !== previa) return;
        pausa = pausaParaLogro(f, null, turnos);
        presentar();
      });
    },
    actualizar(foto, n, evento, consultaActiva = false) {
      pausa = pausaParaLogro(foto, evento, turnos);
      if (!pausa && fiesta.open) fiesta.close();
      if ((consultaActiva || (foto.fase !== f?.fase && evento)) && panel.open) cerrar();
      zona.inert = consultaActiva;
      if (f?.fase === "final" && foto.fase === "pregunta" && !canal) {
        plan = null;
        preparando = fallo = false;
        generacion++;
        local = null;
        hist = {};
        vistos = {};
        registro.hidden = true;
        registro.open = false;
        registro.replaceChildren(registro.firstChild);
        fiesta.close();
        anuncios.length = 0;
      }
      presencia(foto);
      nivel = n;
      const grupo = turnos ? f.grupo || f.jugadores.length : 1;
      total = Math.ceil(f.total / grupo);
      const nueva = Math.floor(f.q / grupo) + 1;
      if (nueva !== r || f.fase === "final") {
        cerrar();
      }
      r = nueva;
      if (total >= 2 && !preparando) preparar();
      refrescar();
      presentar();
    },
  };
}
