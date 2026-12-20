import { insignia } from "./insignias.js?v=19.4.0";
import { celebrar, retrato } from "./marcador.js?v=19.4.0";
import { rarezas } from "./sorteo.js?v=19.4.0";
import { el } from "./dom.js?v=19.4.0";
import { leer, planDePartida } from "./sorteo.js?v=19.4.0";
// Un logro se anuncia en la siguiente pausa sin encuesta, reloj ni evento.
// La recompensa queda registrada al instante, aunque el aviso tenga que esperar.
export function pausaParaLogro(f, evento, turnos) {
  if (f.fase === "final") return true;
  if (evento || f.dado || (f.defensa && f.defensa > f.ahora())) return false;
  return f.fase === "resultados" || f.modalidad === "local" || turnos;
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
    el("summary", {}, "Poderes desbloqueados"),
  );
  const fiesta = el("dialog", {
    class: "logro",
    "aria-label": "Misión cumplida",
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
    rueda,
    pulsos = [],
    off,
    pausa = false,
    fin = false,
    preparando = false,
    ultimo = 0,
    fallo = false;
  const pendientes = new Set();
  const cerrar = () => {
    clearTimeout(rueda);
    pulsos.forEach(clearTimeout);
    pulsos = [];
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
        hist[id + key] !== "no"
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
    const { j, m } = anuncios[0];
    fiesta.dataset.tipo = m.tipo;
    fiesta.replaceChildren(
      celebrar(),
      el("small", {}, "★ MISIÓN CUMPLIDA ★"),
      retrato(j.personaje, j.name),
      el("h2", {}, "¡" + j.name + " lo logró!"),
      el("strong", { class: "rareza" }, m.rareza),
      el("p", {}, m.reto),
      el(
        "section",
        { class: "premio-publico" },
        el("small", {}, "RECOMPENSA DESBLOQUEADA"),
        el("b", {class:"poder-icono"}, insignia(m.rareza), m.poder),
      ),
      el("small", {}, "Participar es voluntario."),
      b("Listo", listo),
    );
    fiesta.showModal();
    fiesta.scrollTop = 0;
    window.fiestaSound?.play("final");
  }
  function anunciar(id, key, c) {
    const m = leer(c, datos, nivel),
      j = f.jugadores.find((x) => x.id === id);
    if (!m || !j || vistos[id]?.[key]) return;
    (vistos[id] ??= {})[key] = c;
    registro.hidden = false;
    const titulo = j.name + " · " + m.rareza;
    registro.append(
      el(
        "section",
        {},
        el("strong", {}, titulo),
        el("p", {}, m.reto),
        el("b", {class:"poder-icono"}, insignia(m.rareza), m.poder),
      ),
    );
    const recibo = "logro:" + id + ":" + key;
    if (hist[recibo] !== "leida") {
      anuncios.push({ j, m, id: recibo });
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
    const clave = m && j.id + m.key;
    const salir = () => (cola.length ? siguiente() : cerrar());
    const mostrar = () => {
      if (actual !== j) return;
      const activo = m && hist[clave] === "si";
      const titulo = el(
        "h2",
        {},
        m ? "¡Misión " + m.rareza + "!" : "Tu coartada",
      );
      const elementos = m
        ? [
            titulo,
            el("small", {}, "TU BENEFICIO"),
            el("p", { class: "beneficio poder-icono", "data-tipo":m.tipo }, insignia(m.rareza), m.poder),
            el("strong", {}, "Tu misión"),
            el("p", {class:"consigna-privada"}, m.reto),
            el(
              "small",
              {},
              "Hasta el final de la ronda " + m.fin + " · Todo es voluntario",
            ),
          ]
        : [
            titulo,
            el(
              "p",
              {},
              datos.distracciones[
                (f.jugadores.indexOf(j) + r) % datos.distracciones.length
              ],
            ),
          ];
      if (!m) elementos.push(b("Ocultar", salir));
      else if (activo) {
        elementos.push(
          b("Misión cumplida", async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
              if (canal) {
                pendientes.add(m.key);
                try {
                  await canal.cumplir(m.key, m.codigo);
                } finally {
                  pendientes.delete(m.key);
                }
              }
              if (fin) return;
              anunciar(j.id, m.key, m.codigo);
              if (actual === j) salir();
              refrescar();
            } catch {
              btn.disabled = false;
              btn.textContent = "No se publicó · Reintentar";
            }
          }),
          b("Ocultar", salir),
        );
      } else
        elementos.push(
          b("Aceptar", () => {
            hist[clave] = "si";
            guardar();
            salir();
            refrescar();
          }),
          b("Rechazar", () => {
            hist[clave] = "no";
            guardar();
            salir();
            refrescar();
          }),
        );
      panel.replaceChildren(...elementos);
    };
    if (!panel.open) panel.showModal();
    if (m && hist[clave]) return mostrar();
    const disco = el("div", { class: "disco" }, el("strong", {}, "★"));
    for (let i = 0; i < 10; i++)
      disco.append(
        el(
          "span",
          { style: "--angulo:" + (18 + i * 36) + "deg" },
          i < 6 ? "✦" : i < 9 ? "◆" : "★",
        ),
      );
    const resultado = el(
      "div",
      { class: "parada", role: "status" },
      "¿Qué te tocará?",
    );
    const girar = b("Girar ruleta", () => {
      girar.disabled = true;
      window.fiestaSound?.play("mision");
      const tipo = m?.tipo ?? Math.floor(Math.random() * 3);
      const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
      girar.textContent = "Girando…";
      resultado.textContent = "¡Que gire!";
      const grados = 2160 - [108, 270, 342][tipo];
      if (!reducir) {
        disco.animate(
          [
            { transform: "rotate(0deg)" },
            { transform: "rotate(" + grados + "deg)" },
          ],
          {
            duration: 5100,
            easing: "cubic-bezier(.15,.44,.18,1)",
            fill: "forwards",
          },
        );
        pulsos = [
          210, 470, 750, 1050, 1370, 1710, 2090, 2510, 2980, 3520, 4160,
        ].map((ms) => setTimeout(() => window.fiestaSound?.play("clic"), ms));
      } else disco.style.transform = "rotate(" + grados + "deg)";
      rueda = setTimeout(
        () => {
          if (actual !== j) return;
          resultado.dataset.tipo = tipo;
          resultado.textContent = "¡" + rarezas[tipo] + "!";
          girar.textContent = "¡Ya salió!";
          window.fiestaSound?.play("resultado");
          rueda = setTimeout(
            () => {
              if (m) {
                hist[clave] = "vista";
                guardar();
              }
              mostrar();
            },
            reducir ? 650 : 1350,
          );
        },
        reducir ? 350 : 5100,
      );
    });
    panel.replaceChildren(
      el(
        "h2",
        {},
        canal ? "¡Te tocó una misión secreta!" : "Tu mensaje secreto",
      ),
      el("div", { class: "puntero" }, "▼"),
      disco,
      resultado,
      el(
        "div",
        { class: "leyenda" },
        ...rarezas.map((x, i) =>
          el("span", { "data-tipo": i }, x + " " + [60, 30, 10][i] + " %"),
        ),
      ),
      girar,
      b("Más tarde", cerrar),
    );
  }
  function refrescar() {
    entrada.replaceChildren();
    if (fin || f.fase === "final" || total < 2) return;
    if (fallo) {
      entrada.textContent = "Misiones no disponibles. La partida continúa.";
      return;
    }
    if (!plan || !datos) return;
    if (canal) {
      const m = encontrar(f.yo);
      if (m)
        entrada.append(
          b(
            hist[f.yo + m.key] === "si"
              ? "★ Mi misión · hasta la ronda " + m.fin
              : "¡Te tocó una misión! · Girar",
            () => abrir(f.jugadores.find((j) => j.id === f.yo)),
          ),
        );
    } else {
      if (f.fase === "pregunta" && r !== ultimo && f.jugadores.some((j) => plan[j.id]?.["m" + r])) {
        ultimo = r;
        cola = [...f.jugadores];
        pasar(cola[0]);
      }
      if (ultimo)
        entrada.append(
          b(cola.length ? "Continuar mensajes" : "Mensajes privados", () => {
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
      datos ??= await fetch("data/content/ruleta.json", {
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
                if (id !== f.yo || !pendientes.has(k)) anunciar(id, k, c);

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
      if (consultaActiva && panel.open) cerrar();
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
