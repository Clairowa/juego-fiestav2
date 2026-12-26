import { conSvg } from "./dom.js?v=19.9.0";

export const arte = m => conSvg("span",{class:"cat-arte","aria-hidden":"true"},m.ilustracion);
export const maxGrupo = m => m.max ?? (m.id === "fiesta-cards" ? 8 : 15);
export function avisoGrupo(m,n) {
  const min=m.min ?? 2, max=maxGrupo(m);
  if(n<min) return (min-n===1?"Falta ":"Faltan ")+(min-n);
  if(n>max) return "Máximo "+max;
  return m.guia.jugadores+" jugadores";
}
export const normalizarBusqueda=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function filtrarGuia(modos,grupo,texto) {
  const q=normalizarBusqueda(texto);
  return modos.filter(m=>(grupo==="Todos" || (grupo==="Express"?m.express:m.etiquetas?.includes(grupo)))
    && normalizarBusqueda(m.nombre).includes(q));
}
