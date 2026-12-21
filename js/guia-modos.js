import { arte, portada, filtrarGuia } from "./portada.js?v=19.7.1";
import { controlesRapidos } from "./menu.js?v=19.7.1";
// Guía de consulta del menú. No interviene en la selección ni en las partidas.
import { el } from "./dom.js?v=19.7.1";
import { ir, regresar } from "./navigation.js?v=19.7.1";
import { cargarModos } from "./catalog.js?v=19.7.1";

const modalidad = { online: "En línea", local: "Un solo celular" };
const volver = (texto, fn) => {
  const b = el("button", { type: "button", class: "guia-volver" }, "←", el("span", {}, texto));
  b.addEventListener("click", fn);
  return b;
};
function cabecera(eyebrow, titulo, texto) {
  return el("header", { class: "guia-cabecera" },
    el("span", { class: "guia-kicker" }, eyebrow), el("h1", {}, titulo), el("p", {}, texto));
}
function seccion(titulo, ...contenido) {
  return el("section", { class: "guia-seccion" }, el("h2", {}, titulo), ...contenido);
}
function pasos(items = []) {
  return el("ol", { class: "guia-pasos" }, ...items.map((t,i) =>
    el("li", {}, el("span", {"aria-hidden":"true", class:"guia-num"}, String(i+1)), el("span", {}, t))));
}
function detalle(contenedor, m, desdeInicio) {
  const g = m.guia;
  contenedor.classList.add("fiesta-catalogo","ficha-guia");
  contenedor.append(desdeInicio ? volver("Volver al menú",()=>regresar("menu")) : volver("Todos los juegos", () => regresar("catalogo", { consulta: true })),
    el("div",{class:"cat-hero",style:"--juego:"+m.color},arte(m)),
    el("h1",{class:"cat-nombre"},m.nombre));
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
    if (m.modalidades.includes("online")) {
      const play=el("button",{class:"btn play"},"Jugar en línea");
      play.onclick=()=>ir("sala-nueva",{juego:m.id});
      contenedor.append(play);
    }
    if(m.modalidades.includes("local")){
      const local=el("button",{class:m.modalidades.includes("online")?"btn sec":"btn play"},"Un solo celular");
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
  const m=modos.find(x=>x.id===datos.reglas);
  if(m) {
    detalle(contenedor,m,datos.desdeInicio);
    const zona=el("div",{class:"guia-eventos"});
    contenedor.querySelector(".guia-detalle").after(zona);
    try {
      const guia=await import("./guia-eventos.js?v=19.7.1");
      await guia.mostrarEventos(zona,[m]);
    } catch { zona.remove(); }
    return;
  }
  contenedor.classList.add("fiesta-catalogo","consulta-juegos");
  const atras=el("button",{type:"button",class:"cat-atras","aria-label":"Volver al menú"},"‹");
  atras.onclick=()=>regresar("menu");
  const tabs=el("div",{class:"cat-tabs"});
  const zona=el("div",{});
  contenedor.append(el("header",{},atras,el("h1",{},"Modos de juego"),...controlesRapidos(contexto)),tabs,zona);
  let filtro=datos.filtro || "Todos", texto=datos.texto || "";
  function mostrar(tab) {
    for(const b of tabs.children) b.setAttribute("aria-pressed",String(b.textContent===tab));
    if(tab!=="Juegos") {
      const area=el("div",{class:"guia-eventos"},"Cargando…");
      zona.replaceChildren(area);
      import("./guia-eventos.js?v=19.7.1").then(g=>g.mostrarEventos(area,modos,tab))
        .catch(()=>{area.textContent="No se pudo cargar la sección.";});
      return;
    }
    const buscar=el("input",{type:"search",placeholder:"Buscar un juego","aria-label":"Buscar un juego",value:texto});
    const filtros=el("div",{class:"cat-filtros"});
    const grid=el("div",{class:"cat-grid"});
    function abrir(m) {
      try { history.replaceState({...history.state,d:{consulta:true,filtro,texto,y:scrollY,x:filtros.scrollLeft}},""); } catch {}
      ir("catalogo",{consulta:true,reglas:m.id});
    }
    function actualizar() {
      for(const b of filtros.children) b.setAttribute("aria-pressed",String(b.textContent===filtro));
      const lista=filtrarGuia(modos,filtro,texto);
      grid.replaceChildren(...lista.map(m=>portada(m,()=>abrir(m),null,
        m.guia.jugadores+" · "+(m.modalidades.length>1?"Ambos modos":modalidad[m.modalidades[0]]))));
      if(!lista.length) grid.append(el("p",{class:"cat-vacio",role:"status"},"Sin resultados. Prueba otro nombre o filtro."));
    }
    for(const grupo of ["Todos","Express",...new Set(modos.flatMap(m=>m.etiquetas||[]))]) {
      const b=el("button",{type:"button"},grupo);
      b.onclick=()=>{filtro=grupo;actualizar();};
      filtros.append(b);
    }
    buscar.oninput=()=>{texto=buscar.value;actualizar();};
    zona.replaceChildren(buscar,filtros,grid);
    actualizar();
    filtros.scrollLeft=datos.x || 0;
  }
  for(const tab of ["Juegos","Eventos","Beneficios"]) {
    const b=el("button",{type:"button"},tab);
    b.onclick=()=>mostrar(tab);
    tabs.append(b);
  }
  mostrar(datos.eventos?"Eventos":"Juegos");
  if(datos.y) requestAnimationFrame(()=>{if(contexto.vigente()) window.scrollTo(0,datos.y);});
}
