import { figure } from "./figuras.js?v=18.1.0";
import { el, conSvg } from "./dom.js?v=18.1.0";

export function podioVivo(grupo) {
  return el("div",{class:"podio-vivo vivo"},
    ...grupo.map(({personaje,name},i)=>el("div",{class:"win",style:"--lag:-"+(i*.45)+"s"},
      conSvg("div",{},figure(personaje,5)),el("strong",{class:"placa"},name))));
}
