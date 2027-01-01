import { efecto, mascota, iconoEntrada, pelo, animales, ojos, bocas, rasgos, lentes, extras, estampas } from "./cosmeticos.js?v=20.4.0";
import { actitudes, colecciones, estilos } from "./estilos.js?v=20.4.0";
import { figure, icon } from "./figuras.js?v=20.4.0";
import { el, conSvg } from "./dom.js?v=20.4.0";
import {
  estado,
  guardarPerfil,
  guardarListaLocal,
  cargarListaLocal,
} from "./state.js?v=20.4.0";
import { ir, regresar } from "./navigation.js?v=20.4.0";
import { MAX_NOMBRE, limpiarNombre } from "./players.js?v=20.4.0";
import { svg, normalizar, igual } from "./characters.js?v=20.4.0";
import { alAzar, estiloActual, estilosDisponibles, limits, cast, grupoEjemplo, palettes, encode, decode, polo, primerosNuevos } from "./portrait.js?v=20.4.0";
export function frame(app, ctx) {
  app.classList.add("paper");
  ctx.alSalir(() => app.classList.remove("paper"));
  const host = el("div", { class: "studio-host" }),
    root = host.attachShadow({ mode: "open" }),
    panel = el("section");
  root.append(
    el("link", { rel: "stylesheet", href: "css/actitud.css?v=20.4.0" }),
    el("link", { rel: "stylesheet", href: "css/studio.css?v=20.4.0" }),
    panel,
  );
  app.append(host);
  return panel;
}
export function button(label, fn, cls = "") {
  const b = el("button", { type: "button", class: cls }, label);
  b.onclick = fn;
  return b;
}
export const face = (sel, size) =>
  conSvg("span", { class: "face", style: "--size:" + size + "px" }, svg(sel));
const nuevos = fichas => fichas.map(([nombre])=>nombre);
const nombres = {
  print:["Liso","Rayas","Estrella","Rayo","Deportivo","Capucha","Corazón","Banda","Sonrisa","Blanquirroja","Saturno","Arcade","Diamante","Fútbol",...nuevos(estampas)],
  eye:["Clásicos","Guiño","Felices","Sospecha","Sorpresa","Corazones","Estrellas","Apretados","Tiernos",...nuevos(ojos)],
  mouth:["Sonrisa","Risa","Gatito","Pícara","Asombro","Seriedad","Alegre","Lengua","Puchero",...nuevos(bocas)],
  detail:["Sin detalle",...nuevos(rasgos)],
  lens:["Sin lentes","Redondos","De sol","Rosa","Mariposa","Visor","Corazones","Retro","Monóculo",...nuevos(lentes)],
  hat:["Sin accesorio","Cumpleaños","Corona","Gorra","Lazo","Audífonos","Gorro","Cuernitos","Boina","Chistera","Cinta","Halo","Casco",...nuevos(extras)],
  animal:["Gato","Conejo","Oso","Perro","Panda","Koala","Ratón","Rana","Mapache","Venado","Ajolote","León","Vaquita","Murciélago",...nuevos(animales)],
  style:["Mechón","Lacio","Rizos","Flequillo","Moñitos","Corto","Puntas","Raya al medio","Ondas","Tupé","Cresta","Coletas","Melena","Moño alto",...nuevos(pelo)],
  bg:["Coral","Turquesa","Rosa","Azul","Lima","Sol","Lila","Naranja","Cielo","Chicle","Esmeralda","Cereza","Violeta","Marfil","Grafito","Menta"]
};
function miniatura(d,key,i) {
  const o={...d,suit:0,[key]:i};
  if(key==="print") return conSvg("span",{class:"face camiseta"},polo(o));
  // La miniatura permite comparar cortes y expresiones incluso si llevas visor.
  if(key==="style") o.hat=0;
  if(["style","eye","mouth","detail"].includes(key)) o.lens=0;
  const cara=face(encode(o),58);
  const recorte={eye:"20 23 80 80",mouth:"31 50 58 58",detail:"16 24 88 88",lens:"17 21 86 86"}[key];
  if(recorte) cara.querySelector("svg").setAttribute("viewBox",recorte);
  return cara;
}

export function studio(app, datos, ctx) {
  const panel = frame(app, ctx),
    old = estado.perfil,
    legacy = normalizar(old?.personaje);
  let d = decode(legacy) || cast[0],
    key = "style",
    soloNuevos = false,
    history = [];
  const name = el("input", {
    maxlength: MAX_NOMBRE,
    placeholder: "Tu nombre",
    "aria-label": "Tu nombre",
  });
  name.value = old?.nombre || "";
  const error = el("small", { role: "alert" });
  const area = el("div", { class: "escenario" });
  const save = () => {
    const nombre = limpiarNombre(name.value);
    if (!nombre) {
      if (grupo) mostrarEditor();
      error.textContent = "Escribe tu nombre para jugar.";
      name.focus();
      return;
    }
    const personaje = encode(d);
    const list = estado.local?.jugadores ?? cargarListaLocal();
    const own =
      legacy &&
      old &&
      Array.isArray(list) &&
      list.find(
        (j) =>
          j?.nombre === old.nombre &&
          normalizar(j.personaje) &&
          igual(j.personaje, old.personaje),
      );
    if (own) {
      own.personaje = personaje;
      guardarListaLocal(list);
    }
    guardarPerfil({ nombre, personaje });
    if (datos.volver && !estado.salaPendiente) regresar("menu");
    else ir("menu", {}, { reemplazar: true });
  };
  panel.className="vestidor";
  panel.getRootNode().host.classList.add("editor-personaje");
  panel.ariaLabel=old?"Mi personaje":"Crea tu personaje";
  let grupo=false, abierto="", humano=d.pet?1:d.style, animal=d.pet?d.style:0;
  let cortes={Mujer:1,Hombre:0,[estiloActual(humano)]:humano};
  const guardar=button("GUARDAR",save,"y guardar");
  const volver=button("‹",()=>grupo?mostrarEditor():regresar("menu"),"regresar");
  volver.ariaLabel="Volver";
  const cambiarTipo=button("",()=>{
    change({pet:1-d.pet, style:d.pet?humano:animal});
  },"tipo");
  const undo=button("↶",()=>{
    if(!history.length)return;
    ({d,humano,animal,cortes}=history.pop());
    abierto="";
    render("cambio");
  });
  undo.ariaLabel="Deshacer";
  const azar=button("Azar",()=>change(alAzar(d)),"azar");
  const barra=el("header",{},...(datos.volver?[volver]:[]),cambiarTipo,undo,azar);
  const izquierda=el("div",{class:"lateral izq"}), derecha=el("div",{class:"lateral der"});
  let demo, especiales=false, pack=0, anterior="style",ultimaEspecial="mood";
  const modelo=button("",probar,"modelo");
  function finPrueba(){
    clearTimeout(demo);
    modelo.classList.remove("saluda");
    modelo.querySelector(".ensayo")?.remove();
  }
  ctx.alSalir(finPrueba);
  function probar(){
    finPrueba();
    const entrada=key==="entry";
    const gesto=entrada ? 0 : d.mood===1 ? 6 : actitudes[d.mood][3];
    const nodo=conSvg("span",{class:"ensayo "+(entrada?"llegada":"")},figure(encode(d),gesto));
    modelo.append(nodo);
    if(gesto===0 && !entrada)modelo.classList.add("saluda");
    demo=setTimeout(finPrueba,1700);
  }
  modelo.ariaLabel="Saludar";
  modelo.onanimationend=e=>{if(e.animationName==="saludar") modelo.classList.remove("saluda");};
  name.autocomplete="nickname";
  name.oninput=()=>{error.textContent="";};
  name.onkeydown=e=>{if(e.key==="Enter") name.blur();};
  const placa=el("label",{class:"nombre"},name,el("span",{"aria-hidden":"true"},"✎"));
  const centro=el("div",{class:"centro"},modelo,placa,error);
  const ver=button("Ver al grupo",mostrarGrupo,"ver-grupo");
  const tabs=el("div",{class:"piezas",role:"group","aria-label":"Personalizar"});
  const tira=el("div",{class:"tira",role:"group"});
  const nombrePieza=el("strong",{"aria-live":"polite"});
  const filtro=button("✦ Nuevos",()=>{soloNuevos=!soloNuevos; catalogo();},"filtro-piezas");
  const seleccion=el("div",{class:"seleccion-pieza"},nombrePieza,filtro);
  const bandeja=el("div",{class:"bandeja"},seleccion,tira);
  const cambiarPanel=button("✦ Estilos",()=>{
    if(especiales) ultimaEspecial=key;
    else anterior=key;
    especiales=!especiales;
    abrirPieza(especiales?ultimaEspecial:anterior);
  },"estilos");
  const flecha=(delta,label)=>{
    const b=button(delta>0?"›":"‹",()=>{
      pack=(pack+delta+colecciones.length)%colecciones.length;
      catalogo();
    });
    b.ariaLabel=label;
    return b;
  };
  const pasar=el("div",{class:"pasa-pack"},flecha(-1,"Colección anterior"),flecha(1,"Colección siguiente"));
  const repetir=button("▷ Probar",probar,"filtro-piezas");
  seleccion.append(pasar,repetir);
  area.append(barra,centro,izquierda,derecha,el("div",{class:"opciones-modelo"},cambiarPanel,ver));
  function abrirPieza(k){
    finPrueba();
    key=k;
    abierto="";
    laterales();
    catalogo();
  }
  function mostrarEditor(){
    grupo=false;
    if(datos.volver) barra.prepend(volver);
    barra.insertBefore(undo,azar);
    panel.replaceChildren(area,tabs,bandeja,guardar);
    render();
  }
  function mostrarGrupo(){
    finPrueba();
    grupo=true;
    abierto="";
    const lista=(estado.local?.jugadores ?? cargarListaLocal() ?? []).filter(j=>
      j && normalizar(j.personaje) && !(legacy && j.nombre===old.nombre && igual(j.personaje,legacy)));
    const ejemplos=["Ana","Beto","Caro","Diego","Eli"].map((nombre,i)=>({nombre,personaje:encode(grupoEjemplo[i])}));
    const personas=[{nombre:limpiarNombre(name.value),personaje:encode(d)},...(lista.length?lista:ejemplos)];
    const muestra=el("div",{class:"muestra"});
    personas.forEach(({nombre,personaje},i)=>muestra.append(el("div",{},
      conSvg("div",{},figure(personaje)),el("strong",{class:i?"":"y"},i?nombre:nombre?nombre+" · Tú":"Tú"))));
    panel.replaceChildren(el("header",{},volver,el("h2",{},"Ver al grupo"),undo),
      el("p",{},lista.length?"Así te verás con tu grupo local.":"Así te verás en una sala de ejemplo."),
      muestra,guardar,button("Seguir editando",mostrarEditor));
  }
  function change(p){
    // Las piezas tapadas vuelven a verse en cuanto se edita una de ellas.
    if(d.suit && !("suit" in p) && ["style","hat","shirt","print"].some(k=>k in p)) p={...p,suit:0};
    const cambios=Object.keys(p).filter(k=>p[k]!==d[k]);
    if(!cambios.length) {laterales();return;}
    history.push({d,humano,animal,cortes});
    if(history.length>60) history.shift();
    d={...d,...p};
    if(d.pet) animal=d.style;
    else {
      humano=d.style;
      cortes={...cortes,[estiloActual(humano)]:humano};
    }
    if("pet" in p || Object.keys(p).length>1) abierto="";
    render(cambios.some(k=>["print","shirt","pet","suit"].includes(k))?"atuendo":"cambio");
  }
  function paleta(k,label){
    const menu=el("div",{class:"colores"});
    const activo=abierto===k;
    const toggle=button("",()=>{abierto=activo?"":k;laterales();},"desplegar");
    toggle.ariaLabel=label;
    toggle.setAttribute("aria-expanded",activo);
    if(!activo) toggle.append(el("i",{style:"background:"+palettes[k][d[k]]}));
    toggle.append(label,el("span",{"aria-hidden":"true"},activo?"▴":"▾"));
    menu.append(toggle);
    if(activo) palettes[k].forEach((color,i)=>{
      const b=button("",()=>{abierto="";change({[k]:i});},"tono");
      b.append(el("i",{style:"background:"+color}));
      b.ariaLabel=label+" "+(i+1);
      b.setAttribute("aria-pressed",d[k]===i);
      menu.append(b);
    });
    return menu;
  }
  function laterales(){
    izquierda.replaceChildren();
    derecha.replaceChildren();
    if(!d.pet && !especiales){
      const mujer=estiloActual(d.style)==="Mujer";
      const estilo=button("",()=>change({style:mujer?cortes.Hombre:cortes.Mujer}),"estilo");
      estilo.append(el("b",{"aria-hidden":"true"},mujer?"♀":"♂"),mujer?"Mujer":"Hombre"," ⇄");
      izquierda.append(estilo);
    }
    if(key==="style"){
      if(!d.pet) izquierda.append(paleta("skin","Piel"));
      derecha.append(d.pet?paleta("fur","Pelaje"):paleta("dye","Pelo"));
    }
    if(key==="print") derecha.append(paleta("shirt","Color"));
  }
  function render(efecto=""){
    undo.disabled=!history.length;
    if(grupo) return mostrarGrupo();
    finPrueba();
    if(!especiales && efecto && d[key]<primerosNuevos[key]) soloNuevos=false;
    cambiarTipo.textContent=d.pet?"Animal ⇄":"Persona ⇄";
    const codigo = encode(d);
    if(modelo.dataset.codigo !== codigo.color){
      modelo.classList.remove("saluda");
      const vista=conSvg("span",{class:efecto},figure(codigo));
      if(efecto) vista.append(el("i",{"aria-hidden":"true"},"✦"),el("i",{"aria-hidden":"true"},"✦"));
      modelo.replaceChildren(vista);
      modelo.dataset.codigo = codigo.color;
    }
    area.style.setProperty("--fondo-avatar",palettes.bg[d.bg]);
    laterales();
    catalogo();
  }
  let claveTira="";
  function especial(){
    const [tema,...looks]=colecciones[pack];
    const conjunto=key==="pack";
    const lista=conjunto?looks.map(v=>v.nombre):estilos[key];
    nombrePieza.textContent=conjunto?tema+" · "+(pack+1)+"/"+colecciones.length:
      key==="mood"?actitudes[d.mood][2]:lista[d[key]];
    pasar.hidden=!conjunto;
    repetir.hidden=!["entry","mood"].includes(key);
    const seVe=conjunto || key==="suit";
    const baseMini={...d,suit:0};
    if(conjunto)for(const k of Object.keys(looks[0].piezas))baseMini[k]=0;
    const clave=[key,pack,seVe?encode(baseMini).color:""].join("/");
    if(clave!==claveTira){
      claveTira=clave;
      tira.replaceChildren(...lista.map((nombre,i)=>{
        const piezas=conjunto ? looks[i].piezas : {[key]:i};
        const b=button("",()=>{
          change(piezas);
          if(key==="entry" || key==="mood")probar();
        });
        b.title=b.ariaLabel=nombre;
        let dibujo;
        if(seVe) dibujo=figure(encode({...d,...piezas}));
        else if(key==="mood") dibujo=icon(actitudes[i][3]);
        else if(key==="entry") dibujo=iconoEntrada(i);
        else if(!i) dibujo='<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3"><circle cx="20" cy="20" r="15"/><path d="M10 10L30 30"/></svg>';
        else if(key==="buddy") dibujo='<svg viewBox="78 110 48 43" stroke="#121933" stroke-linejoin="round">'+mascota(i)+'</svg>';
        else dibujo='<svg viewBox="-2 6 26 26" stroke="#121933" stroke-linejoin="round">'+efecto(i)+'</svg>';
        b.append(conSvg("span",{"aria-hidden":"true"},dibujo),el("small",{},nombre));
        return b;
      }));
      tira.scrollLeft=0;
    }
    const indice=conjunto?looks.findIndex(v=>Object.entries(v.piezas).every(([k,n])=>d[k]===n)):d[key];
    marcar(indice);
  }
  function catalogo(){
    const labels=especiales?{mood:"Actitud",entry:"Entrada",buddy:"Mascota",aura:"Efecto",suit:"Disfraz",pack:"Colección"}:{style:d.pet?"Tipo":"Pelo",eye:"Ojos",mouth:"Boca",detail:"Cara",lens:"Lentes",hat:"Extras",print:"Polo",bg:"Fondo"};
    const tipo=especiales?"especial":String(d.pet);
    if(tabs.dataset.tipo!==tipo){
      tabs.dataset.tipo=tipo;
      cambiarPanel.textContent=especiales?"‹ Vestidor":"✦ Estilos";
      tabs.replaceChildren();
      for(const [k,label] of Object.entries(labels)){
        const b=button(label,()=>abrirPieza(k));
        b.dataset.pieza=k;
        tabs.append(b);
      }
    }
    for(const b of tabs.children){
      const activa=b.dataset.pieza===key;
      b.classList.toggle("y",activa);
      b.setAttribute("aria-pressed",activa);
    }
    tira.ariaLabel=labels[key];
    tira.dataset.tipo=especiales?key:"";
    filtro.hidden=especiales;
    modelo.ariaLabel=especiales || d.mood?"Probar estilo":"Saludar";
    if(especiales)return especial();
    pasar.hidden=repetir.hidden=true;
    const lista=nombres[key==="style" && d.pet?"animal":key];
    nombrePieza.textContent=lista[d[key]];
    filtro.textContent=soloNuevos?"Ver todo":"✦ Nuevos";
    filtro.setAttribute("aria-pressed",soloNuevos);
    const indices=key==="style"?estilosDisponibles(d):Array.from({length:limits[key]},(_,i)=>i);
    const opciones=soloNuevos ? indices.filter(i=>i>=primerosNuevos[key]) : indices;
    // Al tocar una miniatura las otras siguen iguales. Conservar el foco y
    // la posición del carrusel mientras el usuario se prueba la colección.
    const clave=[key,soloNuevos,key==="style"?estiloActual(d.style):"",encode({...d,[key]:0}).color].join("/");
    if(clave!==claveTira){
      claveTira=clave;
      tira.ariaLabel=labels[key];
      tira.replaceChildren(...opciones.map(i=>{
        const b=button(miniatura(d,key,i),()=>change({[key]:i}));
        b.title=b.ariaLabel=lista[i];
        return b;
      }));
      tira.scrollLeft=0;
    }
    marcar(opciones.indexOf(d[key]));
  }
  function marcar(indice){
    for(const [i,b] of [...tira.children].entries()){
      b.classList.toggle("y",i===indice);
      b.classList.toggle("pick",i===indice);
      b.setAttribute("aria-pressed",i===indice);
    }
    const b=tira.children[indice];
    if(b){
      const min=b.offsetLeft+b.offsetWidth-tira.clientWidth+6;
      tira.scrollLeft=Math.min(b.offsetLeft-4,Math.max(tira.scrollLeft,min));
    }
  }
  mostrarEditor();
}
