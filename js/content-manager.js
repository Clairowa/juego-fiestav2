// Carga, validación y filtro de los JSON de data/content/<modo>/.
const cache = new Map();
export const OPCIONES_POR_DEFECTO = { categoria: "amigos", intensidad: 1 };

import { perfilCarta, ritmo } from "./ritmo.js?v=19.4.0";
import { validar } from "./content-schema.js?v=19.4.0";
export { validar } from "./content-schema.js?v=19.4.0";

// modo = entrada de data/games.json. Devuelve todos los ítems de sus archivos de contenido, ya validados.
export async function cargarContenido(modo) {
  if (cache.has(modo.id)) return cache.get(modo.id);
  const carga = (async () => {
    const items = [], ids = new Set();
    // Descarga paralela y promesa compartida; la combinación conserva el orden original.
    const archivos = await Promise.all((modo.contenido || []).map(async archivo => {
      const ruta = `data/content/${modo.id}/${archivo}`;
      let json;
      try {
        const r = await fetch(ruta, { cache: "no-cache" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        json = await r.json();
      } catch (err) { throw new Error(`No se pudo leer ${ruta} (${err.message}).`); }
      const fallos = validar(json, modo.id, ruta);
      if (fallos.length) throw new Error(fallos.slice(0, 3).join(" · "));
      return { ruta, items: json.items };
    }));
    for (const archivo of archivos) for (const it of archivo.items) {
      if (ids.has(it.id)) throw new Error(`${archivo.ruta}: el id "${it.id}" ya existe en otro archivo de ${modo.id}`);
      ids.add(it.id); items.push(it);
    }
    return items;
  })();
  cache.set(modo.id, carga);
  try { return await carga; } catch (err) { if (cache.get(modo.id) === carga) cache.delete(modo.id); throw err; }
}

// Solo ítems activos de la categoría y la intensidad EXACTA pedidas (y de la modalidad, si el ítem la limita).
export const filtrar = (items, { categoria, intensidad, modalidad, jugadores, region, temas }) => items.filter(it => it.active
  && (!region || region === "mezcla" || it.region === region)
  && (!temas?.length || temas.includes(it.tema))
  && (jugadores !== 2 || (it.votos || 1) === 1)
  && (it.category === "todas" || it.category.includes(categoria)) && it.intensity === intensidad
  && (!it.modalidades || !modalidad || it.modalidades.includes(modalidad)));

// Todas las cartas de la partida, incluidas las verdades y los retos, usan el mismo nivel.
export const mazoPartida = filtrar;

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
  const juego = items[0].game, ids = new Set();
  // En partidas largas, ordenar por la última aparición de cada carta.
  for (const { id } of items) {
    ids.delete(id);
    ids.add(id);
  }
  const historial = [...leerMazo(juego).filter(id => !ids.has(id)), ...ids];
  memoria.set(juego, historial);
  try { localStorage.setItem(claveMazo(juego), JSON.stringify(historial)); sinPersistir.delete(juego); } catch { sinPersistir.add(juego); }
}
export function barajar(items, azar = Math.random) {
  const r = [...items];
  for (let i = r.length - 1; i > 0; i--) {
    const k = Math.floor(azar() * (i + 1));
    [r[i], r[k]] = [r[k], r[i]];
  }
  return r;
}
// Preparar el orden no marca como vistas las cartas pendientes.
export function elegirOrden(items, n, azar = Math.random) {
  if (!items.length || n <= 0) return [];
  return ordenarMazo(items, n, leerMazo(items[0].game), azar);
}

function ordenarMazo(items, n, historial, azar, inicio = 0) {
  const antiguedad = new Map(historial.map((id, i) => [id, i]));
  const unicos = [...new Map(items.map(i => [i.id, i])).values()];
  const nuevos = barajar(unicos.filter(i => !antiguedad.has(i.id)), azar);
  const usados = unicos.filter(i => antiguedad.has(i.id))
    .sort((a, b) => antiguedad.get(a.id) - antiguedad.get(b.id));
  const salida = [], temas = new Map(), pendientes = new Map();
  const secuencia = ritmo(unicos, usados, inicio + n);
  const tema = i => (secuencia && perfilCarta(i)?.tema) || i.tema || i.id;
  const contar = cartas => {
    for (const i of cartas) {
      if (i.tema) pendientes.set(tema(i), (pendientes.get(tema(i)) || 0) + 1);
    }
  };
  contar(nuevos);
  const penalizacionRepetido = secuencia ? 24 : 12;
  // Mantener la variedad al pedir revancha, sin mezclar categorías ni intensidades.
  let ultimo = usados.at(-1), anterior = usados.at(-2);
  for (const reciente of [ultimo, anterior]) {
    if (reciente?.tema) temas.set(tema(reciente), 1);
  }
  // No sacrificar preguntas nuevas por variedad; alternar dentro del conjunto prioritario.
  while (salida.length < Math.min(n, unicos.length)) {
    const fuente = nuevos.length ? nuevos : usados;
    if (fuente === usados && secuencia && !pendientes.size) contar(usados);
    // Ventana limitada de las más antiguas, para no repetir las recientes.
    const limite = nuevos.length || Math.min(4, fuente.length);
    let mejorIndice = 0, minimo = Infinity;
    for (let k=0; k<limite; k++) {
      const i = fuente[k], t = tema(i);
      // Si aplazar este tema ya no dejaría dos cartas entre apariciones,
      // darle preferencia antes de que quede una racha al final del mazo.
      const faltan = pendientes.get(t) || 0;
      const repartir = faltan > 1 && 3 * (faltan - 1) >= fuente.length - 1;
      // Si ya ocupa más de media cola, hay que intercalarlo desde ahora.
      const urgente = secuencia && faltan > 1 && faltan * 2 > fuente.length && (!ultimo || t !== tema(ultimo));
      const score = (ultimo && t === tema(ultimo) ? penalizacionRepetido : 0)
        - (urgente ? 32 : 0)
        + (secuencia?.coste(i, inicio + salida.length) || 0)
        + (anterior && t === tema(anterior) ? 4 : 0)
        + (repartir ? 0 : 6 + (temas.get(t) || 0) * 2)
        + (ultimo && i.votos > 1 && ultimo.votos > 1 ? 8 : 0)
        + (ultimo && (i.votos || 1) === (ultimo.votos || 1) ? 1 : 0);
      if (score < minimo) {
        mejorIndice = k;
        minimo = score;
        if (!secuencia && !minimo) break;
      }
    }
    const [mejor] = fuente.splice(mejorIndice, 1);
    anterior = ultimo;
    ultimo = mejor;
    salida.push(mejor);
    secuencia?.avanzar(mejor);
    const restantes = pendientes.get(tema(mejor));
    if (restantes > 1) pendientes.set(tema(mejor), restantes - 1);
    else pendientes.delete(tema(mejor));
    temas.set(tema(mejor), (temas.get(tema(mejor)) || 0) + 1);
  }
  return salida;
}

// Para elegir libremente, cada turno reserva una verdad y un reto sin repetir.
export const capacidad = items => items[0]?.game === "verdad-o-reto"
  ? Math.min(items.filter(i => i.type === "truth").length, items.filter(i => i.type === "dare").length) : items.length;
export function elegirParejas(items, n) {
  if (!capacidad(items)) return [];
  const ciclos = tipo => {
    const banco = items.filter(i => i.type === tipo);
    const cartas = elegirOrden(banco, n);
    while (cartas.length < n) {
      // Aplicar la misma rotación de temas al reciclar sin alterar el historial guardado.
      const recientes = cartas.slice(-Math.floor(banco.length / 2)).map(i => i.id);
      cartas.push(...ordenarMazo(banco, n - cartas.length, recientes, Math.random, cartas.length));
    }
    return cartas;
  };
  const v = ciclos("truth"), r = ciclos("dare");
  return v.slice(0,r.length).flatMap((i,k) => [i,r[k]]);
}

// Registrar solo la carta visible. La otra opción del turno y las rondas
// pendientes quedan disponibles si se abandona la partida.
export function recordarVistas() {
  let ultima;
  return f => {
    if (f.fase === "final") {
      // La última foto en línea puede incluir aún la carta de la ronda cerrada.
      ultima = undefined;
      return;
    }
    if (f.error || !f.item || f.item.id === ultima || !f.esAnfitrion) return;
    ultima = f.item.id;
    registrarOrden([f.item]);
  };
}

// Serializa el inicio de partidas entre pestañas cuando Web Locks está disponible.
export async function iniciarConMazo(items, n, iniciar) {
  if (!items.length) throw new Error("No hay preguntas disponibles.");
  const ejecutar = async () => {
    const orden = items[0].game === "verdad-o-reto" ? elegirParejas(items, n) : elegirOrden(items, n);
    if (!orden.length) throw new Error("Faltan cartas disponibles.");
    await iniciar(orden);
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
  return `${items[0]?.game === "verdad-o-reto" ? "v4" : "v2"}-${items.length}-${h.toString(36)}`;
}

let carga;
export const cargarMisiones = () =>
  (carga ??= fetch("data/content/misiones.json", { cache: "no-cache" })
    .then((r) => r.json())
    .catch((err) => {
      carga = null;
      throw err;
    }));
