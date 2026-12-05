// Ayudas mínimas para crear elementos del DOM sin escribir HTML a mano.
export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) if (v !== false && v != null) nodo.setAttribute(k, v === true ? "" : v);
  nodo.append(...hijos);
  return nodo;
}

// Inserta un SVG ya construido por characters.js (contenido del catálogo, nunca texto escrito por el usuario).
export function conSvg(etiqueta, atributos, svg) {
  const nodo = el(etiqueta, atributos);
  nodo.innerHTML = svg;
  return nodo;
}
