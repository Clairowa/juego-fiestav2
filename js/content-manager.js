// Contenido de los juegos (Etapa 6): carga, validación y filtro de los JSON de data/content/<modo>/.
// La pantalla para elegir categoría e intensidad llega en la Etapa 7; mientras tanto se usa OPCIONES_POR_DEFECTO.
const cache = new Map();
export const OPCIONES_POR_DEFECTO = { categoria: "amigos", intensidad: 1 };

export function validar(json, juego, ruta) {
  if (!json || !Array.isArray(json.items)) return [`${ruta}: falta la lista 'items'`];
  const fallos = [], vistos = new Set();
  json.items.forEach((it, i) => {
    const quien = `${ruta}, ${it && it.id ? `ítem "${it.id}"` : `ítem n.º ${i + 1}`}`;
    if (!it || typeof it !== "object") { fallos.push(`${quien}: no es un objeto`); return; }
    if (typeof it.id !== "string" || !/^[a-z0-9-]+$/.test(it.id)) fallos.push(`${quien}: 'id' inválido`);
    else if (vistos.has(it.id)) fallos.push(`${quien}: 'id' repetido`); else vistos.add(it.id);
    if (it.game !== juego) fallos.push(`${quien}: 'game' debe ser "${juego}"`);
    if (!(it.category === "todas" || (Array.isArray(it.category) && it.category.length && it.category.every(c => typeof c === "string")))) fallos.push(`${quien}: 'category' debe ser una lista de categorías o "todas"`);
    if (![1, 2, 3].includes(it.intensity)) fallos.push(`${quien}: 'intensity' debe ser 1, 2 o 3`);
    if (typeof it.type !== "string" || !it.type) fallos.push(`${quien}: falta 'type'`);
    if (typeof it.text !== "string" || !it.text.trim()) fallos.push(`${quien}: falta 'text'`);
    if (typeof it.active !== "boolean") fallos.push(`${quien}: 'active' debe ser true o false`);
    if (it.votos !== undefined && ![1, 2, 3].includes(it.votos)) fallos.push(`${quien}: 'votos' debe ser 1, 2 o 3`);
    if (it.modalidades !== undefined && !(Array.isArray(it.modalidades) && it.modalidades.every(m => m === "online" || m === "local"))) fallos.push(`${quien}: 'modalidades' debe usar "online" y/o "local"`);
  });
  return fallos;
}

// modo = entrada de data/games.json. Devuelve todos los ítems de sus archivos de contenido, ya validados.
export async function cargarContenido(modo) {
  if (cache.has(modo.id)) return cache.get(modo.id);
  const items = [], ids = new Set();
  for (const archivo of modo.contenido || []) {
    const ruta = `data/content/${modo.id}/${archivo}`;
    let json;
    try {
      const r = await fetch(ruta, { cache: "no-cache" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      json = await r.json();
    } catch (err) { throw new Error(`No se pudo leer ${ruta} (${err.message}).`); }
    const fallos = validar(json, modo.id, ruta);
    if (fallos.length) throw new Error(`${fallos.slice(0, 3).join(" · ")}${fallos.length > 3 ? ` · (y ${fallos.length - 3} más)` : ""}`);
    for (const it of json.items) { if (ids.has(it.id)) throw new Error(`${ruta}: el id "${it.id}" ya existe en otro archivo de ${modo.id}`); ids.add(it.id); items.push(it); }
  }
  cache.set(modo.id, items);
  return items;
}

// Solo ítems activos de la categoría y la intensidad EXACTA pedidas (y de la modalidad, si el ítem la limita).
export const filtrar = (items, { categoria, intensidad, modalidad, jugadores }) => items.filter(it => it.active
  && (jugadores !== 2 || (it.votos || 1) === 1)
  && (it.category === "todas" || it.category.includes(categoria)) && it.intensity === intensidad
  && (!it.modalidades || !modalidad || it.modalidades.includes(modalidad)));

// n ítems distintos al azar (nunca se repite uno en la misma partida).
export function elegirOrden(items, n, azar = Math.random) {
  const r = [...items];
  for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; }
  return r.slice(0, Math.min(n, r.length));
}

// Huella corta de los ids del contenido: el anfitrión la guarda en la sala y los demás comprueban que tienen la misma versión.
export function firma(items) {
  let h = 5381; for (const ch of items.map(i => i.id).sort().join("|")) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return `${items.length}-${h.toString(36)}`;
}
