import { gatito } from "./gatitos.js?v=20.4.0";
// Elementos públicos o de la vista privada ya filtrada. Los nombres y las
// declaraciones se insertan como texto, nunca dentro de un SVG.
import { el, conSvg } from "./dom.js?v=20.4.0";
import { retrato } from "./marcador.js?v=20.4.0";

// La silueta es siempre la misma, incluso cuando el sospechoso usa un avatar animal.
function persecucion() {
  return conSvg("div",{class:"persecucion","aria-hidden":"true"},
    `<svg viewBox="0 0 280 100" stroke-linecap="round" stroke-linejoin="round" stroke="var(--ink)" stroke-width="4" fill="var(--ink)">
      <path d="M25 90H255M47 79H75M210 73H236" fill="none"/>
      <g class="baliza">
        <path d="M59 50V37a17 17 0 0 1 34 0v13" fill="var(--red)"/>
        <path d="M76 21q17 0 17 17v12H76Z" fill="var(--blue)" stroke="none"/>
        <path d="M66 37q0-6 5-8" stroke="var(--papel-local)"/>
        <path d="M52 50h48v8H52Z"/>
        <path d="M47 39H33M52 22l-9-9M104 22l9-9M104 39h14" stroke="var(--red)"/>
      </g>
      <g class="fugitivo">
        <path d="M151 57Q120 66 124 46Q126 33 114 39" stroke-width="9" fill="none"/>
        <path d="M154 65l-19 15-12-6M175 63l16 15 13-9" stroke-width="11" fill="none" class="zancada"/>
        <path d="M145 68Q138 45 176 40L183 60Q169 73 145 68Z"/>
        <path d="M157 34L159 9L176 20Q186 16 197 21L213 10L211 34Q221 58 188 58Q151 57 157 34Z"/>
        <path d="M178 35l9 3-7 2ZM199 38l8-4-1 6Z" fill="var(--sun)" stroke="var(--sun)" stroke-width="2"/>
        <path d="M169 54q9 9 21 6l-4 7-18-4-21 9 11-13-14-6 15-2Z" fill="var(--red)" stroke-width="3"/>
      </g>
    </svg>`);
}

// El mismo orden que el aro de una ruleta europea, empezando por el cero.
const sectores=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
function rueda(numero) {
  const paso=360/sectores.length;
  const indice=sectores.indexOf(numero);
  const aro=sectores.map((n,i)=>
    '<path transform="rotate('+i*paso+')" stroke="'+(n===0?"var(--mint)":i%2?"var(--red)":"var(--ink)")+'" d="M0-43V-28" stroke-width="6"/>'
  ).join("");
  const giro=indice<0 ? 0 : -indice*paso;
  const centro=indice<0 ? '<path stroke-width="5" d="M0-17V17M-17 0H17"/><circle r="7" fill="var(--sun)"/>' :
    '<text y="8" fill="var(--ink)" text-anchor="middle" stroke="none" style="font:24px var(--title)">'+sectores[indice]+'</text>';
  return conSvg("div",{class:"rueda-suerte","aria-hidden":"true"},
    '<svg viewBox="-55 -55 110 110" stroke="var(--ink)" stroke-width="3">'+
    '<circle r="52" fill="var(--sun)"/><circle r="46" fill="var(--ink)"/>'+
    '<g class="aro-ruleta" style="--caida:'+giro+'deg">'+aro+'</g>'+
    '<circle r="26" fill="var(--cream)"/>'+centro+
    '<g class="bola-ruleta"><circle cy="-35" r="4.5" stroke-width="2" fill="var(--blanco)"/></g></svg>');
}
function astro(sol) {
  const trazo=sol?'<circle cx="20" cy="20" r="9" fill="currentColor"/><path d="M20 2V6M20 34V38M2 20H6M34 20H38M7 7L10 10M30 30L33 33M7 33L10 30M30 10L33 7"/>' :
    '<path fill="currentColor" d="M26 4A17 17 0 1 0 36 26Q14 29 26 4Z"/>';
  return conSvg("span",{class:"astro-fp","aria-hidden":"true"},'<svg viewBox="0 0 40 40" stroke="currentColor" stroke-width="3.5" stroke-linecap="round">'+trazo+'</svg>');
}
function moneda(cara,sello,girando,lado) {
  const caja=el("div",{class:"vuelo-moneda"+(girando?" al-aire":lado?" aterriza":""),"aria-hidden":"true"});
  const disco=el("div",{class:"disco-fp"+(lado==="Sello"?" reverso":"")},
    el("span",{},cara),el("span",{},sello));
  caja.append(disco);
  return caja;
}
function paranoia(e,v,foto) {
  const par=el("div",{class:"eleccion-moneda"},
    el("span",{},foto(e.origen,e.nombre,"sus"),e.nombre),
    el("strong",{},"eligió a",el("i",{"aria-hidden":"true"},"➜")),
    el("span",{},foto(e.persona,v.name,"shock"),v.name));
  if (v.fase==="destino") {
    const abierto=e.lado==="Cara";
    return [par,el("strong",{},abierto?"Cara · Pregunta revelada":"Sello · Pregunta oculta"),conSvg("div",{class:"sobre-fp","aria-hidden":"true"},
      '<svg viewBox="0 0 120 96" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round">'+
      (abierto?'<path d="M10 42L60 5L110 42V89H10Z" fill="var(--red)"/><g class="carta-sobre"><rect x="21" y="12" width="78" height="62" rx="6" fill="var(--cream)"/><path d="M34 25H86M34 35H69"/></g>':"")+
      '<path d="M10 39L60 67L110 39V88H10Z" fill="var(--sun)"/><path d="M10 88L47 60M110 88L73 60"/>'+
      (abierto?"":'<path d="M10 39H110L60 67Z" fill="var(--sun)"/><path d="M49 59V47a11 11 0 0 1 22 0V59" fill="none"/><rect x="43" y="53" width="34" height="28" rx="6" fill="var(--red)"/><path d="M60 63V72"/>')+'</svg>')];
  }
  const disco=moneda(foto(e.persona,v.name,"shock"),"★",e.giro,e.lado);
  const leyenda=el("div",{class:"leyenda-moneda"},...["Cara","Sello"].map((lado,i)=>
    el("span",{"aria-current":e.lado===lado?"true":null},el("b",{},lado),i?"Se oculta":"Se revela")));
  return [par,disco,leyenda];
}
function dado(n) {
  const puntos=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
  return el("span",{class:"dado-fp","aria-hidden":"true"},...puntos[n].map(i=>
    el("i",{style:"grid-area:"+Math.ceil(i/3)+"/"+((i-1)%3+1)})));
}
function rodillos(giro) {
  const simbolos=["★","7","♥","♦","♣"];
  return el("div",{class:"rodillos","aria-hidden":"true"},...[0,1,2].map(i=>
    el("div",{},el("span",{},...Array.from({length:giro?16:1},(_,k)=>
      el("b",{},simbolos[(k+i)%simbolos.length]))))));
}
function casino(e) {
  const tapete=el("div",{class:"tapete-fp"+(e.giro?" azar-activo":"")});
  if (e.balances && e.mesa===2) tapete.append(el("strong",{},e.detalle));
  else if (e.balances && e.mesa===3) tapete.append(el("strong",{},"Pareja ×2  ·  Trío ×10"));
  else if (e.cartas) {
    for (const [i,mano] of e.cartas.entries()) {
      const fila=el("div",{class:"mano-banca"},el("strong",{},e.rotulos[i]));
      for(const c of mano) fila.append(el("b",{class:c==="?"?"dorso-fp":/[♥♦]/.test(c)?"palo-rojo":""},c));
      tapete.append(fila);
    }
  } else if(e.mesa===0) tapete.append(rueda(e.numero));
  else if(e.mesa===1) tapete.append(el("div",{class:"reparto-fp","aria-hidden":"true"},
    ...[0,1,2].map(()=>el("b",{class:"dorso-fp"},"★"))));
  else if(e.mesa===4) tapete.append(moneda(astro(true),astro(false),e.giro,e.detalle==="Luna"?"Sello":e.detalle==="Sol"?"Cara":null));
  else if(e.dado) tapete.append(el("div",{class:"mi-dado"},dado(e.dado),el("b",{},"Tu dado · "+e.dado)),el("strong",{},e.declaracion));
  else if(e.mesa===2) tapete.append(el("div",{class:"cubilete-fp","aria-hidden":"true"},"?"));
  else tapete.append(rodillos(e.giro));
  return tapete;
}
function botonesCasino(acciones,v) {
  const botones=[...acciones.children];
  const e=v.escena;
  if (v.fase==="fichas" && e.mesa===4) {
    botones.slice(0,2).forEach((b,i)=>b.prepend(astro(i===0)));
  } else if (v.fase==="color") {
    acciones.classList.add("sectores-ruleta");
    botones.slice(0,3).forEach((b,i)=>b.append(el("small",{},"Recibes "+e.pagos[i])));
  } else if(v.fase==="fichas" && e.mesa!==4) {
    botones[0]?.classList.replace("play","sec");
    acciones.classList.add("montos-fp");
    for(const b of botones) {
      const valor=b.textContent.split(" ")[0];
      b.replaceChildren(el("b",{},valor),"fichas");
    }
  } else if(v.fase==="mentir" && botones.length>=6) {
    botones[0].classList.replace("play","sec");
    acciones.classList.add("caras-fp");
    botones.slice(0,6).forEach((b,i)=>b.prepend(dado(i+1)));
  }
}
export function decorarEscena(tarjeta,acciones,v,personajes,local) {
  const e=v.escena;
  const foto=(i,nombre,gesto,clase)=>retrato(personajes?.[local?i:nombre],nombre,gesto,clase);
  tarjeta.classList.add("escena-fp","escena-"+e.tipo);
  const cabecera=el("div",{class:"cabecera-escena"});
  if (e.sello) cabecera.append(el("strong",{},e.sello));
  if (e.tipo==="moneda") {
    cabecera.append(...paranoia(e,v,foto));
  } else if(e.tipo==="archivo" || e.tipo==="autor") {
    if(e.persona!==undefined) cabecera.append(foto(e.persona,e.nombre,"sus","foto-caso"));
    else cabecera.append(el("div",{class:"incognita-fp","aria-hidden":"true"},"?"));
  } else if(e.tipo==="ficha") {
    cabecera.append(el("div",{class:"fichaje-fp"},
      foto(e.persona,v.name,"shock","foto-caso"),
      el("b",{"aria-hidden":"true"},v.fase==="defensa"?"¡Habla!":e.aciertos?"¡Pillado!":"¡Se salvó!")));
  } else if (e.tipo==="prueba") {
    cabecera.prepend(persecucion());
  } else if(e.tipo==="casino") {
    cabecera.append(casino(e));
    if(e.saldo!==undefined) cabecera.append(el("div",{class:"apuesta-fp"},
      el("strong",{},e.saldo+" fichas"),el("span",{},"Turno "+e.paso)));
    if(e.cartas) cabecera.append(el("strong",{},"En juego · "+e.monto));
    botonesCasino(acciones,v);
  }
  if(cabecera.childElementCount) tarjeta.prepend(cabecera);
  if(e.filas?.length) tarjeta.append(el("div",{class:"filas-escena"},...e.filas.map((f,i)=>
    el("span",{style:"--orden:"+i},...(i===e.falsa?[el("b",{},"FALSA"),f]:[f])))));
  if(e.balances) {
    const filas=el("div",{class:"balances-fp"});
    for(const [i,{nombre,jugada,cambio,saldo}] of e.balances.entries()) {
      filas.append(el("div",{style:"--orden:"+i},foto(i,nombre,cambio>0?"win":cambio?"sad":"sus"),
        el("span",{},nombre,el("small",{class:e.mesa===3 && jugada?"tirada-fp":""},jugada || "Pasó")),
        el("b",{"data-gana":String(cambio>0)},(cambio>0?"+":"")+cambio),
        el("strong",{},String(saldo),el("small",{},"fichas"))));
    }
    tarjeta.append(filas);
  }
  acciones.classList.add("acciones-escena");
  if (e.personas || acciones.children.length>=3) acciones.classList.add("pares-escena");
}

// Cada animación vive dentro de su tarjeta y desaparece con ella. En los
// turnos secretos solo trabajamos con la vista ya abierta en este equipo.
const presentaciones = {
  charadas:"¡Sin hablar!", "quien-soy":"Pantalla al grupo", "dibuja-y-adivina":"Sin letras ni números",
  "palabra-prohibida":"Solo mira quien explica"
};
function claqueta(racha) {
  const marca=conSvg("span",{class:"claqueta","aria-hidden":"true"},
    '<svg viewBox="0 0 58 50" fill="var(--ink)" stroke="var(--ink)" stroke-linejoin="round" stroke-width="3">'+
    '<path d="M4 18H54V46H4Z"/><g><path d="M4 18L2 10L50 1L52 9Z"/>'+
    '<path stroke="var(--cream)" d="M11 9L18 14M24 7L31 12M37 4L44 9"/></g>'+
    '<path stroke="var(--cream)" d="M12 26H46M12 35H32"/></svg>');
  return el("div",{class:"toma-accion"},marca,
    el("span",{class:"serie-mimo","aria-label":"Racha de "+racha},
      ...[1,2,3].map(i=>el("i",{"aria-hidden":"true",class:i<=racha?"llena":""},"★"))));
}
export function ambientarMesa(modo,tarjeta,acciones,v,personajes,local) {
  const {id}=modo;
  const foto=(i,nombre,gesto)=>retrato(personajes?.[local?i:nombre],nombre,gesto);
  const titulo=tarjeta.querySelector("h1");
  const sello=(texto,tipo="")=>el("strong",{class:"sello-turno "+tipo},texto);
  if(v.fase==="listo" && presentaciones[id]) {
    tarjeta.prepend(el("div",{class:"entrada-elenco"},
      conSvg("div",{"aria-hidden":"true"},gatito(id)),sello(presentaciones[id])));
  }
  if(id==="el-impostor") {
    if(v.fase==="pista") {
      const {numero,total}=v.efecto;
      titulo.after(el("div",{class:"pista-persona"},foto(v.turn,v.name,"sus"),
        el("div",{},el("small",{},"PISTA "+numero+" DE "+total),el("strong",{},v.name))));
    }
    if(v.fase==="voto" && v.actor) {
      acciones.classList.add("acciones-escena","pares-escena");
      for(const [i,b] of [...acciones.children].entries()) {
        b.className="btn sec elegir-persona";
        b.prepend(foto(v.efecto.candidatos[i],b.textContent,"sus"));
      }
    }
  }
  if (id==="bomba-de-palabras" && v.fase==="bomba") {
    const vidas=v.panel.valores[v.turn];
    tarjeta.querySelector(".pase-actual small").replaceChildren(
      el("span",{class:"salud-bomba","aria-label":vidas+(vidas===1?" vida":" vidas")},"♥".repeat(vidas)));
    const mecha=tarjeta.querySelector(".mecha");
    if(mecha) mecha.append(el("span",{class:"chispero","aria-hidden":"true"},
      ...Array.from({length:6},(_,i)=>el("i",{style:"--i:"+i}))));
  }
  if (v.fase==="actuar" && v.actor) titulo.before(claqueta(v.efecto.racha));
  if (v.fase==="describe" && v.prohibidas) {
    const n=v.efecto.pases;
    tarjeta.querySelector(".vetos").after(el("div",{class:"pases-equipo"},
      el("span",{},n===0?"Sin pases":n===1?"Queda 1 pase":"Quedan 2 pases"),
      ...[1,2].map(i=>el("i",{"aria-hidden":"true",class:n>=i?"disponible":""},"➜"))));
  }
  if(id==="cuanto-me-conoces" && ["revela","autoria"].includes(v.fase)) {
    const aciertos=v.panel.aciertos;
    const grupo=el("div",{class:"aciertos-mesa"});
    if(aciertos.length) {
      grupo.append(sello(aciertos.length===1?"Suma un punto":"Suman un punto"));
      for(const [i,nombre] of aciertos.entries()) {
        const k=v.panel.nombres.indexOf(nombre);
        grupo.append(el("span",{style:"--i:"+i,"aria-label":nombre+" +1"},foto(k,nombre,"win"),el("b",{},"+1")));
      }
    } else grupo.append(conSvg("div",{"aria-hidden":"true"},gatito(id)));
    tarjeta.prepend(grupo);
  }
  if(v.fase==="identidad") {
    tarjeta.prepend(el("div",{class:"retrato-identidad"},foto(v.turn,v.name,v.efecto.puntos?"win":"shock"),
      sello(v.efecto.puntos?"¡Adivinaste!":"Tu identidad")));
  }
  if(id==="dibuja-y-adivina" && v.fase==="elegir" && v.actor) {
    acciones.classList.add("lapices-elige");
    for (const [i,b] of [...acciones.children].entries()) {
      b.prepend(el("b",{"aria-hidden":"true","data-numero":i+1}));
    }
  }
  if (v.fase==="cuadro") titulo.before(sello("Dibujo de "+v.name));
}
