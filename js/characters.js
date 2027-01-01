import {encode, decode, portrait, cast} from "./portrait.js?v=20.3.0";

// Los clientes antiguos aún pueden enviar piezas clásicas. El mismo conjunto
// siempre produce el mismo retrato en el perfil, la lista local y las salas.
const antiguos = ["humano","robot","fantasma","gato","monstruo","zorra","venado","pantera"];
export function normalizar(sel) {
  const piezas = decode(sel);
  if (piezas) return encode(piezas);
  if (!antiguos.includes(sel?.cuerpo) || typeof sel.color !== "string") return null;
  const clave = ["cuerpo","color","ropa","sombrero","cara","objeto"].map(k =>
    typeof sel[k] === "string" ? sel[k] : "").join("|");
  let n = 0;
  for (const c of clave) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return encode({...cast[n % cast.length], pet: sel.cuerpo === "humano" ? 0 : 1,
    style: sel.cuerpo === "gato" ? 0 : (n >>> 4) % 6, shirt: (n >>> 8) % 8,
    print: (n >>> 12) % 6, bg: (n >>> 16) % 8});
}
export function igual(a, b) {
  const primero = normalizar(a);
  return !!primero && primero.color === normalizar(b)?.color;
}
export const desdeSala = obj => normalizar(obj) || encode(cast[0]);
export const paraSala = desdeSala;
const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Solo se reutiliza el dibujo validado. El nombre pertenece a cada uso.
const dibujos = new Map();
const MAX_DIBUJOS = 48;
export function svg(sel, titulo = "Personaje") {
  const actual = typeof sel?.color === "string" && (sel.cuerpo === "retrato1" && sel.color.length === 12 || sel.cuerpo === "retrato2" && sel.color.length === 13);
  let dibujo = actual && dibujos.get(sel.color);
  if (!dibujo) {
    const piezas = decode(sel) || decode(desdeSala(sel));
    const clave = encode(piezas).color;
    dibujo = dibujos.get(clave);
    if (!dibujo) {
      dibujo = portrait(piezas);
      if (dibujos.size >= MAX_DIBUJOS) dibujos.delete(dibujos.keys().next().value);
      dibujos.set(clave, dibujo);
    }
  }
  return dibujo.replace("<svg ", () => `<svg role="img" aria-label="${escapar(titulo)}" `);
}
