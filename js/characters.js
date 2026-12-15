import {encode, decode, portrait, cast} from "./portrait.js?v=14.1.0";

// Los clientes antiguos aún pueden enviar piezas clásicas. El mismo conjunto
// siempre produce el mismo retrato en el perfil, la lista local y las salas.
const antiguos = ["humano","robot","fantasma","gato","monstruo","zorra","venado","pantera"];
export function normalizar(sel) {
  if (decode(sel)) return encode(decode(sel));
  if (!antiguos.includes(sel?.cuerpo) || typeof sel.color !== "string") return null;
  const clave = ["cuerpo","color","ropa","sombrero","cara","objeto"].map(k =>
    typeof sel[k] === "string" ? sel[k] : "").join("|");
  let n = 0;
  for (const c of clave) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return encode({...cast[n % cast.length], pet: sel.cuerpo === "humano" ? 0 : 1,
    style: sel.cuerpo === "gato" ? 0 : (n >>> 4) % 6, shirt: (n >>> 8) % 8,
    print: (n >>> 12) % 6, bg: (n >>> 16) % 8});
}
export const igual = (a,b) => !!normalizar(a) && normalizar(a).color === normalizar(b)?.color;
export const desdeSala = obj => normalizar(obj) || encode(cast[0]);
export const paraSala = desdeSala;
const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const svg = (sel, titulo = "Personaje") => portrait(decode(desdeSala(sel))).replace("<svg ", () => `<svg role="img" aria-label="${escapar(titulo)}" `);
