// Personajes (Etapa 2): carga del catálogo (data/characters.json) y dibujo de un personaje armado por piezas.
// Un personaje ("sel") es { cuerpo, color, ropa, sombrero, cara, objeto }: ids del catálogo, o null para "sin pieza".
const CAMPOS = ["cuerpo", "color", "ropa", "sombrero", "cara", "objeto"];
const OPCIONALES = { ropa: "ropas", sombrero: "sombreros", cara: "caras", objeto: "objetos" };
let datos = null;

/* ---------- color ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mez = (h, t, k) => { const a = rgb(h), b = rgb(t); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const FILTROS = { osc: (h, k) => mez(h, "#000000", k / 100), clr: (h, k) => mez(h, "#ffffff", k / 100) };
// Las plantillas del catálogo usan {c} (color elegido), {c-osc20} (20% más oscuro), {c-clr70} (70% más claro)...
const plantilla = (txt, hex) => txt.replace(/\{c(?:-(osc|clr)(\d+))?\}/g, (_, f, k) => f ? FILTROS[f](hex, +k) : hex);

/* ---------- catálogo ---------- */
export async function cargarCatalogo() {
  if (datos) return datos;
  let json;
  try {
    const r = await fetch("data/characters.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    json = await r.json();
  } catch (err) {
    throw new Error(`No se pudo leer data/characters.json (${err.message}). Si abriste index.html con doble clic, usa un servidor local (ver README).`);
  }
  validar(json);
  datos = json;
  return datos;
}
export const catalogo = () => datos;

function problemas(d, sel) {
  if (!sel || typeof sel !== "object") return "no es válido";
  if (!d.cuerpos[sel.cuerpo]) return `usa un cuerpo que no existe (${sel.cuerpo})`;
  if (!d.colores.some(c => c.id === sel.color)) return `usa un color que no existe (${sel.color})`;
  for (const [campo, coleccion] of Object.entries(OPCIONALES))
    if (sel[campo] != null && !d[coleccion][sel[campo]]) return `usa ${campo} que no existe (${sel[campo]})`;
  return "";
}
function validar(d) {
  const faltan = ["colores", "cuerpos", "ropas", "sombreros", "caras", "objetos", "listos"].filter(k => !d || !d[k]);
  if (faltan.length) throw new Error(`data/characters.json: faltan las secciones ${faltan.join(", ")}.`);
  if (!d.listos.length) throw new Error("data/characters.json: la lista 'listos' está vacía.");
  for (const l of d.listos) {
    const m = problemas(d, l.sel);
    if (m) throw new Error(`data/characters.json: el personaje listo "${l.nombre}" ${m}.`);
  }
}

/* ---------- selección ---------- */
export const igual = (a, b) => CAMPOS.every(k => (a[k] || null) === (b[k] || null)
  || (k === "ropa" && !datos.cuerpos[a.cuerpo].ropa && !datos.cuerpos[b.cuerpo].ropa));
export const listoDe = sel => datos.listos.find(l => igual(l.sel, sel)) || null;
const azar = a => a[Math.floor(Math.random() * a.length)];

// Devuelve el personaje guardado si sigue siendo válido con el catálogo actual; si no, null.
export function normalizar(sel) {
  if (!sel || problemas(datos, sel)) return null;
  return Object.fromEntries(CAMPOS.map(k => [k, sel[k] ?? null]));
}
// En la sala se guarda solo lo que el personaje lleva puesto; al leerlo se valida contra el catálogo (nunca se dibuja texto ajeno).
export const paraSala = sel => Object.fromEntries(CAMPOS.filter(k => sel[k] != null).map(k => [k, sel[k]]));
export const desdeSala = obj => normalizar(obj) || { ...datos.listos[0].sel };
export const azarListo = () => ({ ...azar(datos.listos).sel });
export function azarSel() {
  const cuerpo = azar(Object.keys(datos.cuerpos));
  return { cuerpo, color: azar(datos.colores).id,
    ropa: datos.cuerpos[cuerpo].ropa ? azar(Object.keys(datos.ropas)) : null,
    sombrero: Math.random() < .85 ? azar(Object.keys(datos.sombreros)) : null,
    cara: Math.random() < .55 ? azar(Object.keys(datos.caras)) : null,
    objeto: Math.random() < .5 ? azar(Object.keys(datos.objetos)) : null };
}

export function resumen(sel) {
  const nombre = (col, id) => id && datos[col][id] ? datos[col][id].nombre : "—";
  const cuerpo = datos.cuerpos[sel.cuerpo];
  return `${cuerpo.nombre} · ${datos.colores.find(c => c.id === sel.color).nombre} · Ropa: ${cuerpo.ropa ? nombre("ropas", sel.ropa) : "no aplica"} · Sombrero: ${nombre("sombreros", sel.sombrero)} · Cara: ${nombre("caras", sel.cara)} · Objeto: ${nombre("objetos", sel.objeto)}`;
}

/* ---------- dibujo ---------- */
export function dibujo(sel) {
  const B = datos.cuerpos[sel.cuerpo], hex = datos.colores.find(c => c.id === sel.color).hex, t = s => plantilla(s || "", hex);
  const R = B.ropa && sel.ropa ? datos.ropas[sel.ropa] : null, H = sel.sombrero ? datos.sombreros[sel.sombrero] : null;
  const C = sel.cara ? datos.caras[sel.cara] : null, O = sel.objeto ? datos.objetos[sel.objeto] : null;
  const aj = B.ropaAjuste || { dy: 0, s: 1 };
  const ropa = g => g ? `<g transform="translate(60 ${97 + aj.dy}) scale(${aj.s}) translate(-60 -97)">${g}</g>` : "";
  const gorro = g => g ? `<g transform="translate(60 ${B.sombrero.y}) scale(${B.sombrero.s})">${g}</g>` : "";
  const cara = g => g ? `<g transform="translate(60 ${B.ojo})">${g}</g>` : "";
  const objeto = g => g ? `<g transform="translate(${B.mano[0]} ${B.mano[1]})">${g}</g>` : "";
  return ropa(R && R.atras) + t(B.atras) + gorro(H && H.atras) + t(B.base) + ropa(R && R.frente) + t(B.brazos) + t(B.cabeza)
    + cara(C && C.frente) + gorro(H && H.frente) + objeto(O && O.frente);
}
// El título (a menudo el nombre de otro jugador) se escapa: entra en un atributo HTML y no debe poder cerrarlo ni agregar código.
const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const svg = (sel, titulo = "Personaje") => `<svg viewBox="0 0 120 130" role="img" aria-label="${escapar(titulo)}">${dibujo(sel)}</svg>`;
