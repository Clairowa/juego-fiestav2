import { el } from "./dom.js?v=13.4.0";
import { leer, repartir } from "./sorteo.js?v=13.4.0";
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
  const fiesta = el("aside", { class: "logro", role: "status", hidden: true });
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
    timer,
    off,
    fin = false,
    preparando = false,
    ultimo = 0,
    fallo = false;
  const pendientes = new Set();
  const cerrar = () => {
    clearTimeout(rueda);
    panel.close();
    panel.replaceChildren();
    actual = null;
  };
  const ocultar = () => {
    if (document.hidden) cerrar();
  };
  document.addEventListener("visibilitychange", ocultar);
  panel.oncancel = cerrar;
  contexto.alSalir(() => {
    fin = true;
    off?.();
    cerrar();
    clearTimeout(timer);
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
  function anunciar(id, key, c, silencio) {
    const m = leer(c, datos, nivel),
      j = f.jugadores.find((x) => x.id === id);
    if (!m || !j || vistos[id]?.[key]) return;
    (vistos[id] ??= {})[key] = c;
    registro.hidden = false;
    const titulo = j.name + " · " + m.rareza;
    registro.append(el("p", {}, el("strong", {}, titulo), " — " + m.poder));
    if (!silencio) {
      fiesta.replaceChildren(
        el("small", {}, "★ MISIÓN CUMPLIDA"),
        el("strong", {}, titulo),
        el("p", {}, m.reto),
        el("b", {}, m.poder),
        el("small", {}, "Participar es voluntario."),
        b("Listo", () => (fiesta.hidden = true)),
      );
      fiesta.hidden = false;
      window.fiestaSound?.play("final");
      clearTimeout(timer);
      timer = setTimeout(() => (fiesta.hidden = true), 8000);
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
            el("p", { class: "beneficio" }, m.poder),
            el("strong", {}, "Tu misión"),
            el("p", {}, m.reto),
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
              anunciar(j.id, m.key, m.codigo, false);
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
    const girar = b("Girar ruleta", () => {
      girar.disabled = true;
      window.fiestaSound?.play("mision");
      const tipo = m?.tipo ?? Math.floor(Math.random() * 3);
      if (m) {
        hist[clave] = "vista";
        guardar();
      }
      disco.style.transform =
        "rotate(" + (1440 - [108, 270, 342][tipo]) + "deg)";
      rueda = setTimeout(
        mostrar,
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 50 : 2100,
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
      el("small", {}, "Común 60 % · Épica 30 % · Legendaria 10 %"),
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
    if (!plan) return;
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
      if (r !== ultimo && f.jugadores.some((j) => plan[j.id]?.["m" + r])) {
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
      datos ??= await fetch("data/content/ruleta.json", {
        cache: "no-cache",
      }).then((res) => res.json());
      if (fin) return;
      if (!canal)
        plan = repartir(
          f.jugadores.map((j) => j.id),
          total,
        );
      else {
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
        let inicial = true;
        off = canal.escuchar(
          (datos) => {
            if (fin) return;
            for (const [id, lista] of Object.entries(datos))
              for (const [k, c] of Object.entries(lista))
                if (id !== f.yo || !pendientes.has(k))
                  anunciar(id, k, c, inicial);
            inicial = false;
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
    actualizar(foto, n) {
      if (f?.fase === "final" && foto.fase === "pregunta" && !canal) {
        plan = null;
        preparando = fallo = false;
        ultimo = 0;
        hist = {};
        vistos = {};
        registro.hidden = true;
        registro.open = false;
        registro.replaceChildren(registro.firstChild);
        fiesta.hidden = true;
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
    },
  };
}
