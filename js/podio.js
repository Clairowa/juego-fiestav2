import { figure } from "./figuras.js?v=20.4.0";
import { el, conSvg } from "./dom.js?v=20.4.0";
import { insignia } from "./insignias.js?v=20.4.0";

// No inventamos un último puesto si hay empate, equipos, vidas o faltan puntos.
export function ultimoPuesto(panel) {
  const v=panel?.valores;
  if(panel?.tipo!=="puntos" || panel.equipos || !v || v.length<2)return -1;
  const min=Math.min(...v);
  return v.indexOf(min)===v.lastIndexOf(min)?v.indexOf(min):-1;
}
export function podioVivo(grupo,ultimo=null) {
  const podio=el("div",{class:"podio-vivo vivo"+(grupo.length>5?" multitud":"")});
  grupo.forEach(({personaje,name},i)=>{
    const ficha=el("div",{class:"win",style:"--lag:-"+(i*.45)+"s;--orden:"+i},
      conSvg("div",{},figure(personaje,5)),el("strong",{class:"placa"},name));
    podio.append(ficha);
  });
  if(ultimo){
    podio.append(el("div",{class:"fuga sad"},
      conSvg("div",{},figure(ultimo.personaje,6)),
      el("strong",{class:"placa"},ultimo.name),el("small",{},"¡Me voy!")));
  }
  return podio;
}

export function premioVisual(titulo,nombre,motivo) {
  return el("div",{class:"premio-visual"},insignia(titulo),
    el("b",{},titulo),el("span",{},nombre),el("small",{},motivo));
}
