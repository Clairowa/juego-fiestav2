// Elementos públicos o de la vista privada ya filtrada. Los nombres y las
// declaraciones se insertan como texto, nunca dentro de un SVG.
import { el, conSvg } from "./dom.js?v=20.0.0";
import { retrato } from "./marcador.js?v=20.0.0";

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
function rueda() {
  return conSvg("div",{class:"rueda-suerte","aria-hidden":"true"},
    '<svg viewBox="-55 -55 110 110" stroke="var(--ink)" stroke-width="3">'+
    '<circle r="52" fill="var(--sun)"/><circle r="45" fill="var(--ink)"/>'+
    '<circle r="36" fill="none" stroke="var(--red)" stroke-width="16" stroke-dasharray="11.31 11.31"/>'+
    '<circle r="26" fill="var(--mint)"/><path d="M0-20V20M-20 0H20" stroke-width="6"/>'+
    '<circle r="9" fill="var(--sun)"/><circle cx="36" r="6" fill="var(--papel-local)"/></svg>');
}
function ficha(valor,clase) {
  return el("div",{class:"ficha-aire "+clase,"aria-hidden":"true"},el("b",{},valor));
}
function casino(e) {
  const tapete=el("div",{class:"tapete-fp"+(e.giro?" azar-activo":"")});
  if (e.balances && e.mesa===2) tapete.append(el("strong",{},e.detalle));
  else if (e.balances && e.mesa===3) tapete.append(el("strong",{},"Pareja ×2  ·  Trío ×10"));
  else if (e.cartas) {
    for (const [i,mano] of e.cartas.entries()) {
      const fila=el("div",{class:"mano-banca"},el("strong",{},e.rotulos[i]));
      for(const c of mano) fila.append(el("b",{class:/[♥♦]/.test(c)?"palo-rojo":""},c));
      tapete.append(fila);
    }
  } else if(e.mesa===0) tapete.append(rueda());
  else if(e.mesa===1) tapete.append(el("div",{class:"mano-banca"},el("b",{},"A♠"),el("b",{class:"palo-rojo"},"K♥")));
  else if(e.mesa===4) tapete.append(ficha(e.detalle==="Luna"?"☾":e.detalle==="Sol"?"☀︎":"?","sol-luna"));
  else tapete.append(el("div",{class:"rodillos","aria-hidden":"true"},
    ...(e.mesa===2?["⚂","⚄"]:["★","7","♥"]).map(c=>el("b",{},c))));
  return tapete;
}
export function decorarEscena(tarjeta,acciones,v,personajes,local) {
  const e=v.escena;
  tarjeta.classList.add("escena-fp","escena-"+e.tipo);
  const cabecera=el("div",{class:"cabecera-escena"});
  if (e.sello) cabecera.append(el("strong",{},e.sello));
  if (e.tipo==="moneda") {
    const aire=el("div",{class:"vuelo-moneda"+(e.giro?" al-aire":"")},ficha(e.lado==="Sello"?"★":e.lado?"C":"?","oro"));
    if (e.lado==="Cara") aire.querySelector("b").replaceChildren(
      retrato(personajes?.[local?e.persona:v.name],v.name,"shock","cara-moneda"));
    cabecera.append(aire);
  } else if(e.tipo==="archivo") {
    if(e.persona!==undefined) cabecera.append(retrato(personajes?.[local?e.persona:e.nombre],e.nombre,"sus","foto-caso"));
  } else if(e.tipo==="ficha") {
    cabecera.append(retrato(personajes?.[local?e.persona:v.name],v.name,"shock","foto-caso"));
  } else if (e.tipo==="prueba") {
    cabecera.prepend(persecucion());
  } else if(e.tipo==="casino") cabecera.append(casino(e));
  tarjeta.prepend(cabecera);
  if(e.filas?.length) tarjeta.append(el("div",{class:"filas-escena"},...e.filas.map(f=>el("span",{},f))));
  if(e.balances) {
    const filas=el("div",{class:"balances-fp"});
    for(const [i,{nombre,jugada,cambio,saldo}] of e.balances.entries()) {
      filas.append(el("div",{},retrato(personajes?.[local?i:nombre],nombre,cambio>0?"win":cambio?"sad":"sus"),
        el("span",{},nombre,el("small",{},jugada || "Pasó")),
        el("b",{"data-gana":String(cambio>0)},(cambio>0?"+":"")+cambio),
        el("strong",{},String(saldo),el("small",{},"fichas"))));
    }
    tarjeta.append(filas);
  }
  acciones.classList.add("acciones-escena");
  if (e.personas || acciones.children.length>=3) acciones.classList.add("pares-escena");
  if (v.fase==="color") acciones.classList.add("sectores-ruleta");
}
