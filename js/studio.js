import { figure } from "./figuras.js?v=19.0.0";
import { el, conSvg } from "./dom.js?v=19.0.0";
import {
  estado,
  guardarPerfil,
  guardarListaLocal,
  cargarListaLocal,
} from "./state.js?v=19.0.0";
import { ir, regresar } from "./navigation.js?v=19.0.0";
import { MAX_NOMBRE, limpiarNombre } from "./players.js?v=19.0.0";
import { svg, normalizar, igual } from "./characters.js?v=19.0.0";
import { alAzar, estiloActual, estilosDisponibles, limits, cast, palettes, encode, decode } from "./portrait.js?v=19.0.0";
export function frame(app, ctx) {
  app.classList.add("paper");
  ctx.alSalir(() => app.classList.remove("paper"));
  const host = el("div", { class: "studio-host" }),
    root = host.attachShadow({ mode: "open" }),
    panel = el("section");
  root.append(
    el("link", { rel: "stylesheet", href: "css/studio.css?v=19.0.0" }),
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
const designs = ["Liso", "Rayas", "Estrella", "Rayo", "Deportivo", "Capucha", "Corazón", "Banda", "Sonrisa", "Blanquirroja", "Saturno", "Arcade", "Diamante", "Fútbol"];
export function studio(app, datos, ctx) {
  const panel = frame(app, ctx),
    old = estado.perfil,
    legacy = normalizar(old?.personaje);
  let d = decode(legacy) || cast[0],
    key = "style",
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
    const codigo = estado.salaPendiente;
    estado.salaPendiente = null;
    if (datos.volver && !codigo) regresar("menu");
    else ir(codigo ? "unirse" : "menu", codigo ? { codigo } : {}, { reemplazar: true });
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
  const modelo=button("",()=>modelo.classList.toggle("saluda"),"modelo");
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
  area.append(barra,centro,izquierda,derecha,ver);
  function mostrarEditor(){
    grupo=false;
    if(datos.volver) barra.prepend(volver);
    barra.insertBefore(undo,azar);
    panel.replaceChildren(area,tabs,tira,guardar);
    render();
  }
  function mostrarGrupo(){
    grupo=true;
    abierto="";
    const lista=(estado.local?.jugadores ?? cargarListaLocal() ?? []).filter(j=>
      j && normalizar(j.personaje) && !(legacy && j.nombre===old.nombre && igual(j.personaje,legacy)));
    const ejemplos=["Ana","Beto","Caro","Diego","Eli"].map((nombre,i)=>({nombre,personaje:encode(cast[i+1])}));
    const personas=[{nombre:limpiarNombre(name.value),personaje:encode(d)},...(lista.length?lista:ejemplos)];
    const muestra=el("div",{class:"muestra"});
    personas.forEach(({nombre,personaje},i)=>muestra.append(el("div",{},
      conSvg("div",{},figure(personaje)),el("strong",{class:i?"":"y"},i?nombre:nombre?nombre+" · Tú":"Tú"))));
    panel.replaceChildren(el("header",{},volver,el("h2",{},"Ver al grupo"),undo),
      el("p",{},lista.length?"Así te verás con tu grupo local.":"Así te verás en una sala de ejemplo."),
      muestra,guardar,button("Seguir editando",mostrarEditor));
  }
  function change(p){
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
    render(cambios.some(k=>["print","shirt","pet"].includes(k))?"atuendo":"cambio");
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
    if(!d.pet){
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
    const labels={style:d.pet?"Tipo":"Pelo",eye:"Ojos",mouth:"Boca",lens:"Lentes",hat:"Extras",print:"Polo",bg:"Fondo"};
    tabs.replaceChildren();
    for(const [k,label] of Object.entries(labels)){
      const b=button(label,()=>{key=k;abierto="";render();},key===k?"y":"");
      b.setAttribute("aria-pressed",key===k);
      tabs.append(b);
    }
    const anterior=tira.scrollLeft;
    tira.replaceChildren();
    tira.ariaLabel=labels[key];
    const opciones=key==="style"?estilosDisponibles(d):Array.from({length:limits[key]},(_,i)=>i);
    const nombres={
        print:designs,
        lens:["Sin lentes","Redondos","De sol","Rosa","Mariposa","Visor","Corazones","Retro","Monóculo"],
        hat:["Sin accesorio","Cumpleaños","Corona","Gorra","Lazo","Audífonos","Gorro","Cuernitos","Boina","Chistera","Cinta","Halo","Casco"],
        style:d.pet?["Gato","Conejo","Oso","Perro","Panda","Koala","Ratón","Rana","Mapache","Venado","Ajolote","León","Vaquita","Murciélago"]:
          ["Mechón","Lacio","Rizos","Flequillo","Moñitos","Corto","Puntas","Raya al medio","Ondas","Tupé","Cresta","Coletas","Melena","Moño alto"]
      };
    for(const i of opciones){
      const o={...d,...(key==="style"?{hat:0,lens:0}:key==="eye"?{lens:0}:{}),[key]:i};
      const b=button(face(encode(o),58),()=>change({[key]:i}),d[key]===i?"y pick":"");
      if(key==="print"){
        const mini=b.querySelector("svg");
        mini.setAttribute("viewBox","27 76 66 66");
        mini.style.background=palettes.bg[d.bg];
      }
      b.title=b.ariaLabel=nombres[key]?.[i] || labels[key]+" "+(i+1);
      b.setAttribute("aria-pressed",d[key]===i);
      tira.append(b);
    }
    const elegido=tira.children[opciones.indexOf(d[key])];
    tira.scrollLeft=Math.min(elegido.offsetLeft-4,Math.max(anterior,elegido.offsetLeft+elegido.offsetWidth-tira.clientWidth+6));
  }
  mostrarEditor();
}
