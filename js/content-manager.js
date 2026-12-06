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

// Mazo persistente por juego: los IDs no usados tienen prioridad; después, los más antiguos.
const memoria = new Map(), sinPersistir = new Set();
const claveMazo = juego => "fiesta-party:mazo:v1:" + juego;
function leerMazo(juego) {
  if (sinPersistir.has(juego)) return memoria.get(juego) || [];
  try {
    const crudo = JSON.parse(localStorage.getItem(claveMazo(juego)) || "null");
    if (Array.isArray(crudo) && crudo.every(id => typeof id === "string")) {
      memoria.set(juego, [...new Set(crudo)]);
    }
  } catch { /* almacenamiento no disponible: usar memoria de sesión */ }
  return memoria.get(juego) || [];
}
export function registrarOrden(items) {
  if (!items.length) return;
  const juego = items[0].game, ids = new Set(items.map(i => i.id));
  const historial = [...leerMazo(juego).filter(id => !ids.has(id)), ...ids];
  memoria.set(juego, historial);
  try { localStorage.setItem(claveMazo(juego), JSON.stringify(historial)); sinPersistir.delete(juego); } catch { sinPersistir.add(juego); }
}
function barajar(items, azar) {
  const r = [...items];
  for (let i = r.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [r[i], r[k]] = [r[k], r[i]];
  }
  return r;
}
// Selección pura: no cambia el historial hasta confirmar que la partida comenzó.
export function elegirOrden(items, n, azar = Math.random) {
  if (!items.length || n <= 0) return [];
  const historial = leerMazo(items[0].game);
  const antiguedad = new Map(historial.map((id, i) => [id, i]));
  const unicos = [...new Map(items.map(i => [i.id, i])).values()];
  const nuevos = barajar(unicos.filter(i => !antiguedad.has(i.id)), azar);
  const usados = unicos.filter(i => antiguedad.has(i.id))
    .sort((a, b) => antiguedad.get(a.id) - antiguedad.get(b.id));
  const salida = [], temas = new Map();
  // No sacrificar preguntas nuevas por variedad; alternar dentro del conjunto prioritario.
  while (salida.length < Math.min(n, unicos.length)) {
    const fuente = nuevos.length ? nuevos : usados;
    // Ventana limitada de las más antiguas, para no repetir las recientes.
    const candidatos = fuente.slice(0, nuevos.length ? fuente.length : Math.min(4, fuente.length));
    const previo = salida.at(-1);
    const tema = i => i.tema || i.id;
    const score = i => (previo && tema(i) === tema(previo) ? 12 : 0)
      + (temas.get(tema(i)) || 0) * 2
      + (previo && (i.votos || 1) > 1 && (previo.votos || 1) > 1 ? 8 : 0)
      + (previo && (i.votos || 1) === (previo.votos || 1) ? 1 : 0);
    const mejor = candidatos.reduce((a, b) => score(b) < score(a) ? b : a);
    fuente.splice(fuente.indexOf(mejor), 1);
    salida.push(mejor);
    temas.set(tema(mejor), (temas.get(tema(mejor)) || 0) + 1);
  }
  return salida;
}

// Serializa el inicio de partidas entre pestañas cuando Web Locks está disponible.
export async function iniciarConMazo(items, n, iniciar) {
  if (!items.length) throw new Error("No hay preguntas disponibles.");
  const ejecutar = async () => {
    const orden = elegirOrden(items, n);
    await iniciar(orden);
    registrarOrden(orden);
    return orden;
  };
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(claveMazo(items[0].game), ejecutar) : ejecutar();
}

// Huella determinista del contenido completo, independiente del orden de claves e ítems.
function canonico(v) {
  if (Array.isArray(v)) return "[" + v.map(canonico).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canonico(v[k])).join(",") + "}";
  return JSON.stringify(v);
}
export function firma(items) {
  let h = 5381;
  const contenido = canonico([...items].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (let i = 0; i < contenido.length; i++) h = ((h * 33) ^ contenido.charCodeAt(i)) >>> 0;
  return `v2-${items.length}-${h.toString(36)}`;
}
