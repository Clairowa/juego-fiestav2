// Dibujos locales. El título solo elige el diseño, nunca se inserta en el SVG.
import { conSvg, el } from "./dom.js?v=20.5.0";

const dibujos = {
  serpiente: ["comun", '<path d="M10 33Q0 30 10 24L24 23Q30 22 24 18H15C1 15 7 3 20 4Q34 3 31 13L25 15Q40 26 26 31Z" fill="var(--sun)"/><path d="M19 10h1m7 0h1M14 29h8"/><path d="m12 15-6 3-3-2m3 2-1 3" stroke="var(--red)"/>'],
  halo: ["equipo", '<ellipse cx="20" cy="8" rx="14" ry="5" fill="var(--sun)"/><circle cx="20" cy="24" r="12"/><path d="M15 21h1m8 0h1m-10 6q5 5 10 0"/>'],
  rayo: ["sun", '<path d="M22 3 6 23h11l-1 14 18-22H22z"/><path d="m13 7-3-3M6 14l-4-1m26 15 5 4"/>'],
  micro: ["pink", '<path d="M15 17 4 32l4 4 16-12z"/><circle cx="24" cy="15" r="11" fill="var(--sun)"/><path d="m15 9 15 15M9 27l4 4"/>'],
  cine: ["equipo", '<path d="M5 15h30v19H5zM4 15 3 9l29-6 2 6z"/><path d="m10 8 5 4m5-6 5 4M17 20l8 5-8 5z" fill="var(--red)"/>'],
  lupa: ["comun", '<path d="m22 26 10 11 5-5-11-10" fill="var(--sun)"/><circle cx="16" cy="16" r="12"/><path d="M10 16q0-6 6-6" fill="none"/>'],
  dado: ["red", '<rect x="6" y="6" width="28" height="28" rx="7"/><path d="M13 13h1m12 0h1m-7 7h1m-8 7h1m12 0h1" stroke-width="5"/>'],
  gesto: ["pink", '<circle cx="20" cy="20" r="16" fill="var(--sun)"/><path d="M12 15h5m10-1v3M11 22h18q-9 17-18 0z"/>'],
  regalo: ["mint", '<path d="M6 16h28v19H6zM3 12h34v8H3z"/><path d="M17 12h6v23h-6zM20 12C0 13 14-6 20 12c6-18 20 1 0 0Z" fill="var(--red)"/>'],
  rueda: ["pink", '<circle cx="20" cy="21" r="16" fill="var(--sun)"/><path d="M20 21 6 13a16 16 0 0 0 0 16zM20 21l14-8a16 16 0 0 1 0 16z" fill="var(--mint)"/><circle cx="20" cy="21" r="4"/><path d="M14 2h12l-6 11z" fill="var(--red)"/>'],
  estrella: ["comun", '<path d="m20 3 5 11 12 2-9 9 2 12-10-6-10 6 2-12-9-9 12-2z" fill="var(--sun)"/>'],
  gema: ["epica", '<path d="m3 15 8-9h18l8 9-17 21z"/><path d="M3 15h34M20 6l-7 9 7 21 7-21z" fill="var(--pink)"/>'],
  corona: ["legendaria", '<path d="M7 31 3 10l10 7 7-13 7 13 10-7-4 21z" fill="var(--red)"/><path d="M7 27h26v6H7zM20 15l4 5-4 4-4-4z"/>'],
  bomba: ["sun", '<circle cx="17" cy="24" r="12" fill="var(--red)"/><path d="M11 22q1-4 5-4M19 12Q20 2 29 8m4-5-1 10m-5-5 10 1" fill="none"/>'],
  equipo: ["comun", '<path d="M8 36V4m1 2q7-5 14 0t12-1v17q-6 5-13 0T9 22z" fill="var(--sun)"/><path d="m16 13 4 4 7-6" fill="none"/>'],
};
const porNombre = new Map([
  ["Micrófono abierto","micro"], ["Mitad santos, mitad caos","halo"],
  ["Archivo desclasificado","lupa"], ["Club de inocentes","halo"], ["Ni con árbitro","equipo"],
  ["A contracorriente","rayo"], ["Mente colmena","equipo"], ["La funa de la noche","micro"],
  ["Bajo sospecha","lupa"],
  ["La corona de la noche","corona"], ["El más funado","micro"],
  ["Sin miedo al ridículo","gesto"], ["Sobrevivió de milagro","bomba"],
  ["As de la mesa","gema"], ["Una sola mente","estrella"], ["País dividido","equipo"],
  ["Testamento","cine"], ["Destino final","bomba"], ["Resurrección","halo"], ["Sobreviviente","corona"],
  ["El Judas","serpiente"], ["Manipulador profesional","lupa"], ["Se vendió solo","micro"],
  ["Cómplices involuntarios","gesto"], ["Amigo de utilería","cine"], ["Demasiada confianza","gema"],
  ["Desconocidos con recuerdos","lupa"], ["El infiltrado","serpiente"], ["Lengua criminal","micro"],
  ["Milagro médico","halo"], ["Cero absoluto","dado"], ["Remontada bíblica","corona"],
  ["Pacto con el diablo","corona"], ["Sin miedo al éxito","regalo"], ["Mucho texto","micro"],
  ["El traidor","serpiente"], ["El santo","halo"], ["Cómplices","lupa"],
  ["Cementerio de secretos","bomba"], ["Expediente limpio","halo"], ["Su pasado lo condena","cine"],
  ["El rarito","gesto"], ["Almas gemelas","regalo"], ["Funado nacional","micro"],
  ["Común","estrella"], ["Épica","gema"], ["Legendaria","corona"],
  ["Juego sucio","rayo"], ["Sorpresas compartidas","regalo"],
  ["Reacción colectiva","gesto"], ["¡Todos a una!","gesto"], ["¡Boom!","bomba"],
  ["Reto de equipo","equipo"], ["Dado de la derrota","dado"],
  ["Mitad y mitad","equipo"], ["Por un pelito","gesto"], ["Cambio de guion","cine"],
  ["Foto finish","corona"], ["La última factura","regalo"], ["Jurado en huelga","lupa"],
  ["Manual de instrucciones","gema"], ["Locutor de combi","micro"], ["Óscar de barrio","corona"],
  ["Museo del garabato","estrella"], ["Peritaje artístico","lupa"], ["Identidad fantasma","halo"],
]);
function elegir(titulo) {
  if (porNombre.has(titulo)) return porNombre.get(titulo);
  if (/disco|emojis|mascota|club|estatua|camiseta/i.test(titulo)) return "gesto";
  if (/película|cine|riesgo|lenta|póster|paralelo/i.test(titulo)) return "cine";
  if (/sospech|prueba|policial|juicio|coartada|mente|fuente/i.test(titulo)) return "lupa";
  if (/defiéndete|comunicado|prensa|doblaje|sonora|narración|hora|publicidad/i.test(titulo)) return "micro";
  if (/shot|plan|desastre|horóscopo|socio/i.test(titulo)) return "dado";
  if (/presupuesto|soborno|oferta/i.test(titulo)) return "regalo";
  return "rayo";
}
export function insignia(titulo) {
  return sello(elegir(titulo));
}
export function sello(tipo) {
  const [color,trazos]=dibujos[tipo];
  return conSvg("span", {class:"insignia", "aria-hidden":"true", style:"--placa:var(--"+color+")"},
    '<svg viewBox="0 0 40 40" fill="var(--blanco)" stroke="var(--sobre-color)" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+trazos+'</svg>');
}

export function cartelEvento(id,evento,nivel=1) {
  return el("aside",{class:"sorpresa",role:"status","data-evento":id},
    insignia(evento.titulo), el("small",{},"SORPRESA DE RONDA"),
    el("strong",{},evento.titulo), el("span",{},evento.frases[nivel-1] ?? evento.frases[0]));
}
