import {frame,button,face} from "./studio.js?v=19.2.0";
import {figure,modes} from "./figuras.js?v=19.2.0";
import {cast,encode} from "./portrait.js?v=19.2.0";
// Menú principal y pantallas de paso (Etapa 3): menú, modalidad, ajustes y avisos de "próximamente".
import { el, conSvg } from "./dom.js?v=19.2.0";
import { ir, regresar } from "./navigation.js?v=19.2.0";
import { estado, salaGuardada } from "./state.js?v=19.2.0";

const ICONS = {
  sol:'<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  luna:'<path stroke-linejoin="round" d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
  'sound-off':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
  'sound-on':'<path d="M3 9v6h4l5 4V5L7 9H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  auto:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 3-2 3v2l2 3-2 3-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-3 2-3v-2L2 8l2-3 3 1 2-1z"/>'
};
const icon = nombre => conSvg("span", { class: "club-icon", "aria-hidden": "true" }, `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[nombre]}</svg>`);

function botonVolver(destino, datos) {
  const b = el("button", { type: "button", class: "volver" }, "← Volver");
  b.addEventListener("click", () => regresar(destino, datos));
  return b;
}

export function controlesRapidos(contexto) {
  const esNoche = () => document.documentElement.dataset.theme === "dark";
  const tema = button("", () => window.fiestaTema.elegir(esNoche() ? "light" : "dark"), "icon-btn");
  function pintarTema() {
    tema.replaceChildren(icon(esNoche() ? "sol" : "luna"));
    tema.title = esNoche() ? "Cambiar a Día" : "Cambiar a Noche";
    tema.ariaLabel = tema.title;
  }
  pintarTema();
  // En Automático el sistema puede cambiar el tema mientras el menú está abierto.
  const cambiosTema = new MutationObserver(pintarTema);
  cambiosTema.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  contexto.alSalir(() => cambiosTema.disconnect());

  const sonido = el("button", { type: "button", class: "icon-btn" });
  function pintarSonido() {
    const activo = !!window.fiestaSound?.enabled();
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"));
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.setAttribute("aria-label", activo ? "Desactivar sonido" : "Activar sonido");
  }
  sonido.addEventListener("click", () => { window.fiestaSound?.toggle(); pintarSonido(); });
  pintarSonido();
  return [tema, sonido];
}

// La vista previa comparte los retratos con la sala. Cada gesto sustituye al anterior.
function escenario(perfil, contexto) {
  const otros=cast.map(encode).filter(p=>p.color!==perfil.personaje.color);
  const elenco=[otros[0],otros[1],perfil.personaje,otros[2],otros[3]];
  const tiempos=new Map();
  const fila=el("div",{class:"group"});
  const actores=elenco.map((p,i)=>{
    const propio=i===2;
    const b=button("",()=>reaccion(i,Math.floor(Math.random()*3)),propio?"principal":"invitado");
    b.ariaLabel=propio?"Hacer reaccionar a mi personaje":"Animar personaje "+(i+1);
    b.style.setProperty("--pausa",(-i*.81)+"s");
    b.replaceChildren(conSvg("span",{},figure(p)));
    if(propio)b.append(el("strong",{"aria-hidden":"true"},"Tú"));
    fila.append(b);
    return b;
  });
  function reaccion(i,k){
    if(!contexto.vigente() || document.hidden)return;
    clearTimeout(tiempos.get(i));
    const b=actores[i];
    b.firstElementChild.replaceWith(conSvg("span",{class:modes[k][0]},figure(elenco[i],k)));
    tiempos.set(i,setTimeout(()=>{
      b.firstElementChild.replaceWith(conSvg("span",{},figure(elenco[i])));
      tiempos.delete(i);
    },1300));
  }
  const inicio=setTimeout(()=>{
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)reaccion(2,0);
  },850);
  contexto.alSalir(()=>{
    clearTimeout(inicio);
    tiempos.forEach(t=>clearTimeout(t));
  });
  return fila;
}

let desplazamiento=0;
async function mostrarPortadas(fila,contexto){
  try{
    const [{cargarModos},{arte}]=await Promise.all([
      import("./catalog.js?v=19.2.0"),import("./portada.js?v=19.2.0")
    ]);
    const modos=await cargarModos();
    if(!contexto.vigente())return;
    fila.replaceChildren(...modos.map(m=>{
      const b=button("",()=>ir("catalogo",{consulta:true,reglas:m.id,desdeInicio:true}),"miniatura");
      b.style.setProperty("--juego",m.color);
      b.append(arte(m),el("strong",{},m.nombre));
      return b;
    }));
    fila.scrollLeft=desplazamiento;
    contexto.alSalir(()=>{desplazamiento=fila.scrollLeft;});
  }catch{
    if(contexto.vigente())fila.replaceChildren(button("Reintentar cargar juegos",()=>mostrarPortadas(fila,contexto)));
  }
}

export function pintarMenu(app, datos = {}, contexto) {
  const perfil = estado.perfil;
  if (!perfil) { ir("perfil"); return; }
  const shell=frame(app,contexto);
  shell.className="inicio";
  shell.getRootNode().host.classList.add("menu-inicio");
  const guia=()=>ir("catalogo",{consulta:true});
  const jugador=button("",()=>ir("perfil",{volver:true}),"chip");
  jugador.append(face(perfil.personaje,32),el("strong",{},perfil.nombre),el("span",{"aria-hidden":"true"},"✎"));
  jugador.ariaLabel="Editar mi personaje";
  const [tema, sonido] = controlesRapidos(contexto);
  const settings=button("",()=>ir("ajustes"),"icon-btn");
  settings.ariaLabel="Ajustes";settings.append(icon("settings"));
  const logo=el("h1",{class:"logo","aria-label":"Fiesta Party"},
    ...Array.from("FIESTA",(letra,i)=>el("b",{style:"--i:"+i},letra)),el("span",{},"PARTY"));
  const hero=el("div",{class:"escena-inicio"},el("header",{},jugador,tema,sonido,settings),logo,escenario(perfil,contexto));
  const acciones=el("div",{class:"acciones-inicio"});
  if (!estado.guardadoOk) acciones.append(el("small",{role:"alert"},"El navegador no pudo guardar tu perfil."));
  const sala=salaGuardada();
  if(sala)acciones.append(button("Volver a tu sala · "+sala,()=>ir("unirse",{codigo:sala,auto:true},{sinHistorial:true}),"t"));
  const fila=el("div",{class:"portadas",role:"group","aria-label":"Reglas por juego"});
  acciones.append(button("JUGAR",()=>ir("modalidad"),"y playNow"),
    button("Un solo celular",()=>{estado.modalidad="local";ir("catalogo",{modalidad:"local",origen:"menu"})},"single"),
    el("div",{class:"row"},button("Crear sala",()=>ir("sala-nueva"),"t"),button("Unirme",()=>ir("unirse"),"b")),
    el("div",{class:"ver-modos"},button("Modos de juego",guia),button("Ver todos ›",guia)),fila);
  shell.append(hero,acciones);
  // No cargar la guía hasta que el carrusel se acerque a la pantalla.
  if(!("IntersectionObserver" in window)) return mostrarPortadas(fila,contexto);
  const observador=new IntersectionObserver(([entrada])=>{
    if(!entrada.isIntersecting || !contexto.vigente())return;
    observador.disconnect();
    mostrarPortadas(fila,contexto);
  },{rootMargin:"80px"});
  observador.observe(fila);
  contexto.alSalir(()=>observador.disconnect());
}
export function pintarModalidad(app) {
  const opcion = (id, titulo, texto, color) => {
    const b = el("button", { type: "button", class: "modalidad", style: `--m:${color}` },
      el("strong", {}, titulo), el("span", {}, texto));
    b.addEventListener("click", () => { estado.modalidad = id; ir("catalogo", { modalidad: id, origen:"modalidad" }); });
    return b;
  };
  app.append(el("section", { class: "tarjeta" },
    botonVolver("menu"),
    el("h1", {}, "¿Cómo van a jugar?"),
    opcion("online", "En línea", "Cada quien juega desde su propio celular. Se comparte un código de sala.", "#4CC9F0"),
    opcion("local", "Un solo celular", "Todos reunidos, pasándose el celular. Nadie más tiene que conectarse.", "#FF9F1C")));
}

export function pintarPronto(app, { titulo = "Próximamente", texto = "Esta parte está en camino.", sinChip = false, volverA = "menu", datosVolver = {} } = {}) {
  const volver = el("button", { type: "button", class: "btn play" }, volverA === "menu" ? "Volver al menú" : "Volver");
  volver.addEventListener("click", () => ir(volverA, datosVolver));
  app.append(el("section", { class: "tarjeta" },
    botonVolver(volverA, datosVolver),
    sinChip ? "" : el("span", { class: "chip pronto" }, "Próximamente"),
    el("h1", {}, titulo), el("p", {}, texto), volver));
}

function selectorTema() {
  const tema = window.fiestaTema;
  const grupo = el("div", { class: "ajustes-opciones", role: "group", "aria-labelledby": "titulo-tema" });
  for (const [valor, nombre] of [["auto", "Automático"], ["light", "Día"], ["dark", "Noche"]]) {
    const boton = el("button", {
      type: "button", class: "btn sec", "aria-pressed": String(tema.opcion === valor)
    }, icon({auto:"auto",light:"sol",dark:"luna"}[valor]), nombre);
    boton.addEventListener("click", () => {
      tema.elegir(valor);
      for (const opcion of grupo.children) {
        opcion.setAttribute("aria-pressed", String(opcion === boton));
      }
    });
    grupo.append(boton);
  }
  return grupo;
}

export function pintarAjustes(app) {
  const zona = el("div", { class: "zona-conexion" });
  const audio = window.fiestaSound;
  const sonido = el("button", { type:"button", class:"sonido-control" });
  const muestra = el("button",{type:"button",class:"escuchar"}, "Probar efecto");
  const valor = el("output",{for:"volumen"});
  const volumen = el("input", { type:"range", id:"volumen", min:5, max:100, step:5, value:audio?.volumen() ?? 100 });
  function reflejar() {
    const activo = !!audio?.enabled();
    sonido.setAttribute("aria-pressed", String(activo));
    sonido.replaceChildren(icon(activo ? "sound-on" : "sound-off"),activo ? "Activado" : "Silenciado");
    volumen.disabled = muestra.disabled = !activo;
    valor.textContent = volumen.value + " %";
  }
  sonido.onclick = () => { audio?.toggle(); reflejar(); };
  volumen.oninput = () => { valor.textContent = volumen.value + " %"; };
  volumen.onchange = () => { audio?.ajustar(volumen.valueAsNumber); audio?.play("acierto"); };
  muestra.onclick = () => audio?.play("dado");
  reflejar();
  const probar = el("button", { type: "button", class: "btn sec" }, "Probar conexión con Firebase");
  probar.addEventListener("click", () => import("./connection-status.js?v=19.2.0").then(m => m.probarConexion(zona)));
  app.append(el("section", { class: "tarjeta preferencias" },
    el("header",{},botonVolver("menu"),el("h1", {}, "Ajustes")),
    el("section",{},el("h2", { id: "titulo-tema" }, "Tema"),selectorTema(),
      el("p", {}, "Automático sigue el tema de tu celular.")),
    el("section",{},el("header",{},el("h2",{},"Sonido"),sonido),
      el("label",{for:"volumen"},"Volumen de efectos",valor),volumen,muestra),
    el("details",{},el("summary",{},"Conexión en línea"),
      el("p", {}, "Comprueba si puedes conectarte a las salas."), probar, zona)));
}
