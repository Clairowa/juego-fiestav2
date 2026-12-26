import { arte, filtrarGuia, normalizarBusqueda } from "./portada.js?v=19.9.0";
import { icon, libro, opcionesJuego } from "./menu.js?v=19.9.0";
import { el } from "./dom.js?v=19.9.0";
import { regresar } from "./navigation.js?v=19.9.0";
import { cargarModos } from "./catalog.js?v=19.9.0";

const modalidad = { online: "En línea", local: "Un celular" };
function reglas(m, alJugar) {
  const g = m.guia;
  const datos = m.modalidades.length > 1 ? "Ambos modos" : modalidad[m.modalidades[0]];
  const ficha = el(
    "details",
    { class: "regla", name: "reglas", style: "--juego:" + m.color },
    el(
      "summary",
      {},
      arte(m),
      el("span", {}, m.nombre, el("small", {}, g.jugadores + " jugadores · " + datos)),
      icon("chev"),
    ),
  );
  ficha.ontoggle = () => {
    if (!ficha.open) return;
    // Montar las instrucciones largas solo si se consultan.
    if (ficha.childElementCount === 1) {
      const variantes = el(
        "details",
        { class: "variantes" },
        el("summary", {}, "Reglas y variantes"),
        el("ul", {}, ...g.reglas.map((t) => el("li", {}, t))),
      );
      if (g.extra) variantes.append(el("strong", {}, g.extra.titulo), el("p", {}, g.extra.texto));
      ficha.append(
        el("p", { class: "objetivo" }, g.objetivo),
        el("b", {}, g.tiempo),
        el("ol", {}, ...g.pasos.map((t) => el("li", {}, t))),
        ...m.modalidades.map((tipo) => el("p", {}, el("b", {}, modalidad[tipo] + " · "), g[tipo])),
        variantes,
      );
      if (m.estado === "disponible") ficha.append(...opcionesJuego(m, "todos", () => alJugar(m)));
      else ficha.append(el("p", {}, "Próximamente"));
    }
    const area = ficha.closest(".guia-area");
    if (area && ficha.getBoundingClientRect().top - area.getBoundingClientRect().top > area.clientHeight * 0.33)
      ficha.scrollIntoView({ block: "start" });
  };
  return ficha;
}

export async function pintarGuiaModos(app, datos = {}, contexto) {
  const salir = () => regresar(datos.desdeCatalogo ? "catalogo" : "menu");
  const cerrar = el("button", { type: "button", class: "cat-atras", "aria-label": "Cerrar guía" }, icon("cerrar"));
  cerrar.onclick = salir;
  const tabs = el("nav", { class: "cat-tabs", "aria-label": "Secciones de la guía" });
  const zona = el("div", { class: "guia-area" });
  app.append(
    el(
      "section",
      { class: "fiesta-catalogo consulta-juegos" },
      el("header", {}, libro(), el("h1", {}, "Cómo se juega"), cerrar),
      tabs,
      zona,
    ),
  );
  let modos;
  try {
    modos = await cargarModos();
  } catch {
    zona.append(el("p", { role: "alert" }, "No se pudo abrir la guía. Intenta volver a entrar."));
    return;
  }
  if (!contexto.vigente()) return;
  let texto = datos.texto || "";
  function guardar(m) {
    try {
      history.replaceState({ ...history.state, d: { ...datos, reglas: m.id, texto, y: zona.scrollTop } }, "");
    } catch {}
  }
  function mostrar(tab) {
    for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.textContent === tab));
    zona.scrollTop = 0;
    const lista = el("div", { class: "guia-eventos" });
    const placeholder = tab === "Eventos" ? "Buscar un juego o evento" : "Buscar un juego";
    const entrada = el("input", {
      type: "search",
      placeholder,
      "aria-label": placeholder,
      value: tab === "Reglas" ? texto : "",
    });
    const sinResultados = el("p", { role: "status", hidden: true }, "Sin resultados. Prueba otra palabra.");
    zona.replaceChildren(...(tab === "Beneficios" ? [] : [entrada]), lista, sinResultados);
    if (tab === "Reglas") {
      const fichas = new Map(modos.map((m) => [m, reglas(m, guardar)]));
      entrada.oninput = () => {
        texto = entrada.value;
        const visibles = filtrarGuia(modos, "Todos", texto);
        lista.replaceChildren(...visibles.map((m) => fichas.get(m)));
        sinResultados.hidden = !!visibles.length;
      };
      entrada.oninput();
      const elegida = fichas.get(modos.find((m) => m.id === datos.reglas));
      if (elegida) elegida.open = true;
      return;
    }
    lista.textContent = "Cargando…";
    import("./guia-eventos.js?v=19.9.0")
      .then(async (g) => {
        if (!lista.isConnected) return;
        await g.mostrarEventos(lista, modos, tab);
        if (!lista.isConnected || tab !== "Eventos") return;
        entrada.oninput = () => {
          const q = normalizarBusqueda(entrada.value);
          let total = 0;
          for (const grupo of lista.querySelectorAll("details")) {
            const completo = normalizarBusqueda(grupo.querySelector("summary").textContent).includes(q);
            let coincide = false;
            for (const evento of grupo.querySelectorAll(".guia-modalidad")) {
              evento.hidden =
                !completo && !normalizarBusqueda(evento.querySelector("strong").textContent).includes(q);
              if (!evento.hidden) coincide = true;
            }
            grupo.hidden = !coincide;
            grupo.open = coincide && !completo;
            if (coincide) total++;
          }
          sinResultados.hidden = !!total;
        };
        entrada.oninput();
      })
      .catch(() => {
        lista.textContent = "No se pudo cargar la sección.";
      });
  }
  for (const tab of ["Reglas", "Eventos", "Beneficios"]) {
    const b = el("button", { type: "button" }, tab);
    b.onclick = () => mostrar(tab);
    tabs.append(b);
  }
  mostrar(datos.eventos ? "Eventos" : "Reglas");
  if (datos.y)
    requestAnimationFrame(() => {
      if (contexto.vigente()) zona.scrollTop = datos.y;
    });
}
