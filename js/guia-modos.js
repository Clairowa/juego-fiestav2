// Guía de consulta del menú. No interviene en la selección ni en las partidas.
import { el, conSvg } from "./dom.js?v=16.2.0";
import { ir, regresar } from "./navigation.js?v=16.2.0";
import { cargarModos } from "./catalog.js?v=16.2.0";

const modalidad = { online: "En línea", local: "Un solo celular" };
const estadoTexto = m => m.estado === "disponible" ? "Disponible" : "Próximamente";
const estadoClase = m => m.estado === "disponible" ? "guia-disponible" : "guia-pendiente";
const chip = (texto, clase = "") => el("span", { class: "guia-chip " + clase }, texto);
const arte = m => conSvg("div", { class: "guia-arte", "aria-hidden": "true" }, m.ilustracion);
const irGuia = id => ir("catalogo", id ? { consulta: true, reglas: id } : { consulta: true });
const volver = (texto, fn) => {
  const b = el("button", { type: "button", class: "guia-volver" }, "←", el("span", {}, texto));
  b.addEventListener("click", fn);
  return b;
};
function cabecera(eyebrow, titulo, texto) {
  return el("header", { class: "guia-cabecera" },
    el("span", { class: "guia-kicker" }, eyebrow), el("h1", {}, titulo), el("p", {}, texto));
}
function tarjeta(m) {
  const b = el("button", { type: "button", class: "guia-modo", style: "--modo:" + m.color, "aria-label": "Cómo se juega: " + m.nombre },
    arte(m),
    el("div", { class: "guia-cuerpo" },
      el("div", { class: "guia-etiquetas" }, chip(estadoTexto(m), estadoClase(m))),
      el("h2", {}, m.nombre), el("p", {}, m.descripcion),
      el("div", { class: "guia-etiquetas" }, ...m.modalidades.map(x => chip(modalidad[x]))),
      el("span", { class: "guia-cta" }, "Cómo se juega", el("span", {"aria-hidden":"true"}, "→"))));
  b.addEventListener("click", () => irGuia(m.id));
  return b;
}
function seccion(titulo, ...contenido) {
  return el("section", { class: "guia-seccion" }, el("h2", {}, titulo), ...contenido);
}
function pasos(items = []) {
  return el("ol", { class: "guia-pasos" }, ...items.map((t,i) =>
    el("li", {}, el("span", {"aria-hidden":"true", class:"guia-num"}, String(i+1)), el("span", {}, t))));
}
function detalle(contenedor, m) {
  const g = m.guia;
  contenedor.append(volver("Todos los juegos", () => regresar("catalogo", { consulta: true })),
    el("section", { class:"guia-hero", style:"--modo:"+m.color },
      arte(m), el("div", {class:"guia-hero-copy"},
        el("div", {class:"guia-etiquetas"}, chip(estadoTexto(m), estadoClase(m))),
        el("h1", {}, m.nombre), el("p", {}, m.descripcion),
        el("div",{class:"guia-etiquetas"}, ...m.modalidades.map(x => chip(modalidad[x]))))));
  if (!g) {
    contenedor.append(seccion("Cómo se juega", el("p", {}, "La guía de este juego todavía se está preparando.")));
    return;
  }
  if (m.estado !== "disponible") contenedor.append(el("p", {class:"guia-aviso"}, "Reglas previstas · Este juego todavía no está disponible. Algunos detalles pueden cambiar antes del lanzamiento."));
  const datos = el("div", {class:"guia-datos"},
    el("div", {}, el("small", {}, "JUGADORES"), el("strong", {}, g.jugadores)),
    el("div", {}, el("small", {}, "TIEMPO"), el("strong", {}, g.tiempo)));
  const reglas = seccion("Reglas importantes", el("ul", {class:"guia-lista"}, ...g.reglas.map(t => el("li", {}, t))));
  const modalidades = seccion("Modalidades",
    ...m.modalidades.map(x => el("div", {class:"guia-modalidad"},
      el("strong", {}, modalidad[x]), el("p", {}, g[x] || "Detalles en preparación."))));
  contenedor.append(datos, el("div", {class:"guia-detalle"},
    el("div", {class:"guia-col"}, seccion("Objetivo", el("p", {}, g.objetivo)),
      seccion("Cómo jugar", pasos(g.pasos))),
    el("div", {class:"guia-col"}, reglas, modalidades,
      ...(g.extra ? [seccion(g.extra.titulo, el("p", {}, g.extra.texto))] : []))));
  if(m.estado==="disponible"){
    const play=el("button",{class:"btn play"},"Jugar en línea");
    play.onclick=()=>ir("sala-nueva",{juego:m.id});
    contenedor.append(play);
    if(m.modalidades.includes("local")){
      const local=el("button",{class:"btn sec"},"Un solo celular");
      local.onclick=()=>ir("local-jugadores",{juegoGuia:m.id,titulo:m.nombre,min:m.min,max:m.max});
      contenedor.append(local);
    }
  }
}
export async function pintarGuiaModos(app, datos = {}, contexto) {
  app.classList.add("guia-activa");
  contexto?.alSalir(() => app.classList.remove("guia-activa"));
  const contenedor = el("div", { class:"guia-shell" });
  app.append(el("section", { class:"fp-guia", "aria-label":"Guía de juegos" }, contenedor));
  contenedor.append(volver("Volver al menú", () => regresar("menu")), cabecera("FIESTA PARTY", "Modos de juego", "Cargando la guía…"));
  let modos;
  try { modos = await cargarModos(); }
  catch (err) {
    if (contexto && !contexto.vigente()) return;
    contenedor.replaceChildren(volver("Volver al menú", () => regresar("menu")),
      cabecera("FIESTA PARTY", "No se pudo abrir la guía", "Intenta volver a entrar."), el("p", {role:"alert"}, err.message));
    return;
  }
  if (contexto && !contexto.vigente()) return;
  contenedor.replaceChildren();
  if (datos.eventos) {
    contenedor.append(volver("Modos de juego", () => regresar("catalogo", { consulta: true })),
      cabecera("FIESTA PARTY", "Eventos", "Descubre qué puede pasar y qué puedes ganar. Participar siempre es opcional."));
    const zona = el("div", {class:"guia-eventos"}, "Cargando eventos…");
    contenedor.append(zona);
    try {
      const guia = await import("./guia-eventos.js?v=16.2.0");
      if (zona.isConnected) await guia.mostrarEventos(zona, modos);
    } catch {
      zona.textContent = "No se pudieron cargar los eventos. Vuelve a abrir la guía.";
    }
    return;
  }
  const eventos = el("button", {class:"btn play enlace-eventos", type:"button"}, "⚡ Eventos y beneficios →");
  eventos.onclick = () => ir("catalogo", {consulta:true, eventos:true});
  const m = datos.reglas && modos.find(x => x.id === datos.reglas);
  if (m) return detalle(contenedor, m);
  contenedor.append(volver("Volver al menú", () => regresar("menu")),
    cabecera("GUÍA DE LA FIESTA", "Modos de juego", "Conoce las reglas antes de empezar. Toca cualquier juego para descubrir cómo se juega."),
    eventos,
    el("div", {class:"guia-resumen"}, chip(modos.filter(x=>x.estado==="disponible").length + " disponibles", "guia-disponible"),
      chip(modos.filter(x=>x.estado!=="disponible").length + " próximamente", "guia-pendiente")),
    el("div", {class:"guia-grid"}, ...modos.map(tarjeta)));
}
