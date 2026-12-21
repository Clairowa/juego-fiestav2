const ESTADOS = { disponible: "Disponible", proximamente: "Próximamente" };
const MODALIDADES = { online: "En línea", local: "Un solo celular" };
let carga;

export function cargarModos() {
  // El menú y la guía pueden solicitar los mismos datos casi al mismo tiempo.
  return carga ??= leerModos().catch(error=>{carga=null;throw error;});
}

async function leerModos() {
  let json;
  try {
    const r = await fetch("data/games.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    json = await r.json();
  } catch (err) {
    throw new Error(`No se pudo leer data/games.json (${err.message}).`);
  }
  const fallos = validar(json);
  if (fallos.length) throw new Error(`data/games.json tiene errores: ${fallos.slice(0, 4).join(" · ")}${fallos.length > 4 ? ` · (y ${fallos.length - 4} más)` : ""}`);
  return json.modos;
}

export function validar(json) {
  if (!json || !Array.isArray(json.modos) || !json.modos.length) return ["falta la lista 'modos' o está vacía"];
  const fallos = [], vistos = new Set();
  json.modos.forEach((m, i) => {
    const quien = m && m.id ? `modo "${m.id}"` : `modo n.º ${i + 1}`;
    if (!m || typeof m !== "object") { fallos.push(`${quien}: no es un objeto`); return; }
    if (typeof m.id !== "string" || !/^[a-z0-9-]+$/.test(m.id)) fallos.push(`${quien}: 'id' debe ser texto con letras minúsculas, números y guiones`);
    else if (vistos.has(m.id)) fallos.push(`${quien}: 'id' repetido`); else vistos.add(m.id);
    for (const c of ["nombre", "descripcion"]) if (typeof m[c] !== "string" || !m[c].trim()) fallos.push(`${quien}: falta '${c}'`);
    if (!ESTADOS[m.estado]) fallos.push(`${quien}: 'estado' debe ser "disponible" o "proximamente" (tiene ${JSON.stringify(m.estado)})`);
    if (!Array.isArray(m.modalidades) || !m.modalidades.length || m.modalidades.some(x => !MODALIDADES[x])) fallos.push(`${quien}: 'modalidades' debe usar "online" y/o "local"`);
    if (typeof m.modulo !== "string" || !/^games\/[a-z0-9-]+\.js$/.test(m.modulo)) fallos.push(`${quien}: 'modulo' debe verse como "games/mi-modo.js"`);
    if (m.estilo !== undefined && !["grupal", "turnos"].includes(m.estilo)) fallos.push(`${quien}: 'estilo' debe ser "grupal" o "turnos"`);
    if (m.contenido !== undefined && !(Array.isArray(m.contenido) && m.contenido.every(f => typeof f === "string" && /^[a-z0-9-]+\.json$/.test(f)))) fallos.push(`${quien}: 'contenido' debe ser una lista de archivos .json`);
    if (typeof m.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(m.color)) fallos.push(`${quien}: 'color' debe ser un color como "#FF5DA2"`);
    if (typeof m.ilustracion !== "string" || !m.ilustracion.trim().startsWith("<svg")) fallos.push(`${quien}: 'ilustracion' debe ser un SVG`);
  });
  return fallos;
}


export function seleccionar(modos, modalidad, filtro, favoritos) {
  return modos.filter(m => m.estado === "disponible" && (modalidad === "todos" || m.modalidades.includes(modalidad)) &&
    (filtro === "Todos" || (filtro === "Favoritos" ? favoritos.has(m.id) :
      filtro === "Express" ? !!m.express : m.etiquetas?.includes(filtro))));
}
