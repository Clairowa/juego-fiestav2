import { el, conSvg } from "./dom.js?v=16.1.1";
import { cargarModos, seleccionar } from "./catalog.js?v=16.1.1";
import { ir, regresar, sinMovimiento } from "./navigation.js?v=16.1.1";
import { controlesRapidos } from "./menu.js?v=16.1.1";
import { estado } from "./state.js?v=16.1.1";

// Anuncios independientes de los modos que se pueden iniciar.
const proximos = [
  ["Charadas","--pink",'<path d="M14 14 Q40 22 66 14 V34 Q65 56 40 62 Q15 56 14 34Z"/><path fill="none" d="M24 32q5-9 10 0m12 0q5-9 10 0M29 42q11 16 22 0"/>'],
  ["Dibuja y adivina","--mint",'<path d="M13 58L18 39 53 5Q58 1 69 17L34 52Z"/><path fill="none" d="M18 39L34 52M46 12L62 25M40 60q8-12 15-4t15-5"/>'],
  ["¿Quién soy?","--sun",'<rect x="18" y="6" width="44" height="56" rx="9"/><path fill="none" d="M30 26a10 10 0 1 1 15 9q-5 3-5 7m0 8v1"/>']
];
function anuncio([nombre,color,dibujo]) {
  const ilustracion = `<svg viewBox="0 0 80 68" stroke="var(--sobre-color)" fill="var(--cream)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${dibujo}</svg>`;
  return el("article",{class:"cat-juego cat-anuncio",style:"--juego:var("+color+")"},
    el("div",{class:"cat-portada"},arte({ilustracion}),el("strong",{},nombre),el("small",{},"Próximamente")));
}

const clave = "fiesta-favoritos";
const favoritos = new Set();
try {
  const lista = JSON.parse(localStorage.getItem(clave));
  if (Array.isArray(lista)) lista.forEach(id => favoritos.add(id));
} catch {}
const arte = m => conSvg("span", {class:"cat-arte","aria-hidden":"true"},m.ilustracion);
function boton(clase, accion, ...contenido) {
  const b = el("button",{type:"button",class:clase},...contenido);
  b.onclick = accion;
  return b;
}

function carrusel(lista, vista, jugar) {
  const pista = el("div",{class:"ex-pista"});
  const puntos = el("div",{class:"ex-puntos"});
  const zona = el("section",{class:"express","aria-label":"Fiesta Express","aria-roledescription":"carrusel"});
  let indice = Math.min(vista.indice || 0,lista.length-1), timer, visible = true;
  const pausa = boton("ex-pausa",() => {
    vista.pausa = !vista.pausa;
    programar();
  });
  function programar() {
    clearTimeout(timer);
    const detenido = vista.pausa || sinMovimiento();
    pausa.dataset.estado = detenido ? "play" : "pause";
    pausa.setAttribute("aria-label",detenido ? "Reproducir carrusel" : "Pausar carrusel");
    pausa.hidden = sinMovimiento() || lista.length < 2;
    if (visible && !detenido && !document.hidden && lista.length > 1)
      timer = setTimeout(() => mover((indice+1)%lista.length),5000);
  }
  function parar() { vista.pausa = true; programar(); }
  const paso = () => pista.children[0].offsetWidth + 12;
  function mover(i, animar = true) {
    pista.scrollTo({left:i*paso(), behavior:animar && !sinMovimiento() ? "smooth" : "instant"});
    marcar(i);
  }
  function marcar(i) {
    indice = vista.indice = i;
    for (let j=0;j<lista.length;j++) {
      pista.children[j].classList.toggle("activa",j===i && visible);
      puntos.children[j].setAttribute("aria-current",String(j===i));
    }
    programar();
  }
  lista.forEach((m,i) => {
    const tarjeta = boton("ex-juego",()=>jugar(m),
      el("span",{class:"ex-copy"},el("strong",{},m.nombre),el("span",{},m.express),
        el("small",{},m.guia.jugadores+" jugadores"),el("b",{},"JUGAR  ›")), arte(m));
    tarjeta.style.setProperty("--juego",m.color);
    tarjeta.setAttribute("aria-label","Jugar "+m.nombre);
    pista.append(tarjeta);
    const punto = boton("ex-punto",()=>{parar();mover(i);});
    punto.setAttribute("aria-label","Mostrar "+m.nombre);
    puntos.append(punto);
  });
  zona.append(el("header",{},el("h2",{},el("span",{"aria-hidden":"true"},"⚡")," Fiesta Express"),pausa),pista,puntos);
  pista.addEventListener("scroll",()=>{
    const i = Math.max(0,Math.min(lista.length-1,Math.round(pista.scrollLeft/paso())));
    if (i!==indice) marcar(i);
  },{passive:true});
  for (const evento of ["pointerdown","focusin","wheel"]) pista.addEventListener(evento,parar,{passive:true});
  const observador = new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    marcar(indice);
  });
  observador.observe(pista);
  const movimiento = matchMedia("(prefers-reduced-motion: reduce)");
  movimiento.addEventListener("change",programar);
  document.addEventListener("visibilitychange",programar);
  const inicial = indice;
  let frame = requestAnimationFrame(()=>{
    frame = requestAnimationFrame(()=>mover(inicial,false));
  });
  return {zona, cerrar(){
    cancelAnimationFrame(frame);
    observador.disconnect();
    clearTimeout(timer);
    movimiento.removeEventListener("change",programar);
    document.removeEventListener("visibilitychange",programar);
  }};
}

export async function pintarCatalogo(app, datos, contexto) {
  const raiz = el("section",{class:"fiesta-catalogo"});
  app.append(raiz);
  const vista = {...datos, filtro:datos.filtro || "Todos"};
  const volver = () => vista.ficha ? regresar("catalogo",{modalidad:vista.modalidad,origen:vista.origen}) : regresar(vista.origen || "menu");
  const atras = boton("cat-atras",volver,"‹");
  atras.setAttribute("aria-label","Volver");
  const titulo = el("h1",{},vista.ficha ? "Cómo se juega" : "¿Qué jugamos?");
  raiz.append(el("header",{},atras,titulo,...controlesRapidos(contexto)));
  let modos;
  try { modos = await cargarModos(); }
  catch { raiz.append(el("p",{role:"alert"},"No se pudo cargar el catálogo. Vuelve a intentarlo.")); return; }
  if (!contexto.vigente()) return;
  let slider;
  contexto.alSalir(()=>slider?.cerrar());
  const guardar = () => {
    try {
      if (history.state?.n === "catalogo") history.replaceState({...history.state,d:{...vista,y:scrollY}},"");
    } catch { /* El catálogo funciona incluso sin acceso al historial. */ }
  };
  function jugar(m) {
    guardar();
    if (vista.modalidad === "online") ir("sala-nueva",{juego:m.id});
    else ir("local-jugadores",{juegoGuia:m.id,titulo:m.nombre,min:m.min,max:m.max});
  }
  function favorito(m, largo=false) {
    const b = boton(largo?"btn sec":"cat-fav",()=>{
      if (favoritos.has(m.id)) favoritos.delete(m.id);
      else favoritos.add(m.id);
      try { localStorage.setItem(clave,JSON.stringify([...favoritos])); } catch {}
      actualizar();
      if (!largo && vista.filtro==="Favoritos") rejilla();
    });
    function actualizar(){
      const si = favoritos.has(m.id);
      b.textContent = largo ? (si?"♥ Quitar de favoritos":"♡ Guardar en favoritos") : (si?"♥":"♡");
      b.setAttribute("aria-label","Favorito · "+m.nombre);
      b.setAttribute("aria-pressed",String(si));
    }
    actualizar();
    return b;
  }
  estado.modalidad = vista.modalidad;
  const disponibles = () => seleccionar(modos,vista.modalidad,"Todos",favoritos);
  const ficha = disponibles().find(m=>m.id===vista.ficha);
  if (ficha) {
    const hero = el("div",{class:"cat-hero",style:"--juego:"+ficha.color},arte(ficha));
    raiz.append(hero,el("h2",{class:"cat-nombre"},ficha.nombre),el("strong",{},ficha.guia.jugadores+" jugadores · "+ficha.guia.tiempo),
      el("p",{},ficha.guia.objetivo),el("ol",{class:"cat-pasos"},...ficha.guia.pasos.map(p=>el("li",{},p))),
      boton("btn play",()=>jugar(ficha),vista.modalidad==="local"?"Elegir jugadores":"Crear sala"),
      favorito(ficha,true));
    return;
  }
  const tabs = el("div",{class:"cat-tabs"});
  const filtros = el("div",{class:"cat-filtros"});
  const fila = el("div",{class:"cat-fila"});
  const grid = el("div",{class:"cat-grid"});
  function detalle(m) {
    guardar();
    ir("catalogo",{modalidad:vista.modalidad,origen:vista.origen,ficha:m.id});
  }
  function rejilla() {
    const lista = seleccionar(modos,vista.modalidad,vista.filtro,favoritos);
    const azar = boton("cat-azar",()=>detalle(lista[Math.floor(Math.random()*lista.length)]),"⚄ Sorpréndeme");
    azar.disabled = !lista.length;
    fila.replaceChildren(el("h2",{},vista.filtro==="Todos"?"Todos los juegos":vista.filtro),azar);
    grid.replaceChildren(...lista.map(m=>el("article",{class:"cat-juego",style:"--juego:"+m.color},
      boton("cat-portada",()=>detalle(m),arte(m),el("strong",{},m.nombre),el("small",{},m.guia.jugadores+" jugadores")),favorito(m))));
    if (vista.filtro==="Todos") grid.append(...proximos.map(anuncio));
    if (!lista.length) grid.append(el("p",{class:"cat-vacio"},"Toca el corazón de un juego para guardarlo aquí."));
  }
  function pintar(){
    slider?.cerrar();
    slider=undefined;
    for (const b of tabs.children) b.setAttribute("aria-pressed",String(b.value===vista.modalidad));
    const juegos=disponibles();
    const etiquetas=["Todos","Favoritos","Express",...new Set(juegos.flatMap(m=>m.etiquetas||[]))];
    filtros.replaceChildren(...etiquetas.map(t=>{
      const b=boton("",()=>{vista.filtro=t;vista.desplazamiento=filtros.scrollLeft;pintar();guardar();},t);
      b.setAttribute("aria-pressed",String(t===vista.filtro));
      return b;
    }));
    filtros.scrollLeft=vista.desplazamiento || 0;
    const rapidos=juegos.filter(m=>m.express);
    raiz.querySelector(".express")?.remove();
    if (vista.filtro==="Todos" && rapidos.length) {
      slider=carrusel(rapidos,vista,jugar);
      filtros.after(slider.zona);
    }
    rejilla();
  }
  for (const [id,nombre] of [["local","Un celular"],["online","En línea"]]) {
    const b=boton("",()=>{
      if (vista.modalidad===id) return;
      estado.modalidad=vista.modalidad=id;
      vista.filtro="Todos";
      vista.indice=vista.desplazamiento=0;
      pintar();guardar();
    },nombre);
    b.value=id;
    tabs.append(b);
  }
  raiz.append(tabs,filtros,fila,grid);
  pintar();
  if (vista.y) requestAnimationFrame(()=>{if(contexto.vigente()) window.scrollTo(0,vista.y);});
}
