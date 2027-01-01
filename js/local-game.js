// Modalidad de un solo celular (Etapa 5): lista de jugadores, personajes al azar y turnos.
// Es lógica pura: no toca pantallas ni Firebase, así el motor de juegos (Etapa 6) la puede usar en las dos modalidades.
import {cast,grupoEjemplo,encode,decode,alAzar} from "./portrait.js?v=20.4.0";
import { normalizar } from "./characters.js?v=20.4.0";
import { MIN_JUGADORES, MAX_JUGADORES, limpiarNombre, nombreUnico, grupoLocal } from "./players.js?v=20.4.0";

export { MIN_JUGADORES, MAX_JUGADORES };
const modelos = [...cast,...grupoEjemplo].map(encode);
const CAMPOS = ["cuerpo", "color", "ropa", "sombrero", "cara", "objeto"];
const firma = sel => CAMPOS.map(k => (sel && sel[k]) || "").join("|");
let contador = 0;

/* ---------- jugadores ---------- */
export const crearJugador = (nombre, personaje) => ({ id: `j${++contador}`, nombre, personaje });

// Hay más modelos que plazas en una partida. Se asignan sin repetir.
export function personajeAlAzar(usados = [], azar = Math.random) {
  const ocupados = new Set(usados.map(firma));
  const libres = modelos.filter(s => !ocupados.has(firma(s)));
  return {...(libres[Math.floor(azar()*libres.length)] ?? modelos[0])};
}

export function agregarJugador(lista, nombreTxt, azar = Math.random) {
  const nombre = limpiarNombre(nombreTxt);
  if (!nombre) return { error: "vacio" };
  if (lista.length >= MAX_JUGADORES) return { error: "lleno" };
  const unico = nombreUnico(nombre, lista.map(j => j.nombre));
  const jugador = crearJugador(unico, personajeAlAzar(lista.map(j => j.personaje), azar));
  return { lista: [...lista, jugador], jugador, renombrado: unico !== nombre };
}
export const quitarJugador = (lista, id) => lista.filter(j => j.id !== id);
// El personaje nuevo siempre es distinto al que tenía y a los de los demás.
export function cambiarPersonaje(lista,id,azar=Math.random) {
  if (!lista.some(j=>j.id===id)) return lista;
  const usados=lista.map(x=>x.personaje);
  // Al renovar un look se pueden usar todas las piezas, incluso con 15 personas.
  const base=modelos[Math.floor(azar()*modelos.length)];
  const propuesta=encode(alAzar(decode(base),azar));
  const personaje=usados.some(s=>firma(s)===firma(propuesta)) ? personajeAlAzar(usados,azar) : propuesta;
  return lista.map(j => j.id===id ? {...j,personaje} : j);
}
// Solo se intercambian los lugares de quienes juegan.
export function mezclarLista(lista, azar = Math.random, descansan = []) {
  const { grupo: r } = grupoLocal(lista, descansan);
  for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; }
  let siguiente = 0;
  return lista.map(j => descansan.includes(j.id) ? j : r[siguiente++]);
}

// Los cambios del editor se aplican juntos. Un nombre repetido se corrige
// en la misma fila para no cambiar el nombre de otra persona sin avisar.
export function validarEdicion(borrador) {
  const nombres = new Set(), lista = [];
  for (const j of borrador) {
    const nombre = limpiarNombre(j.nombre);
    if (!nombre) return { id: j.id, error: "Escribe un nombre." };
    const clave = nombre.toLowerCase();
    if (nombres.has(clave)) return { id: j.id, error: "Ese nombre ya está en el grupo." };
    nombres.add(clave);
    lista.push({ ...j, nombre });
  }
  return { lista };
}

// Recupera la lista guardada de la última vez, descartando lo que ya no sirva (nombres vacíos, personajes que cambiaron...).
export function restaurarLista(crudo, azar = Math.random) {
  if (!Array.isArray(crudo)) return [];
  let lista = [];
  for (const c of crudo.slice(0, MAX_JUGADORES)) {
    const nombre = limpiarNombre(c && c.nombre);
    if (!nombre) continue;
    const unico = nombreUnico(nombre, lista.map(j => j.nombre));
    lista = [...lista, crearJugador(unico, normalizar(c.personaje) || personajeAlAzar(lista.map(j => j.personaje), azar))];
  }
  return lista;
}

/* ---------- turnos ---------- */
// Cada persona pasa una vez por ronda, se use "siguiente" (en orden) o "al azar", y se pueden mezclar los dos.
// Al empezar una ronda nueva no abre el mismo que acaba de ir. Agregar o quitar jugadores a mitad de partida ajusta la ronda.
export function crearTurnos(ids, { azar = Math.random } = {}) {
  let orden = [...ids], yaFue = new Set(), actual = null, ronda = 1, cursor = -1;
  const faltan = () => orden.filter(id => !yaFue.has(id));
  function candidatos() {
    if (!faltan().length) { yaFue = new Set(); ronda++; } // todos pasaron: ronda nueva
    let c = faltan();
    if (c.length === orden.length && actual && orden.length > 1) c = c.filter(id => id !== actual);
    return c;
  }
  const dar = id => { actual = id; cursor = orden.indexOf(id); yaFue.add(id); return id; };
  return {
    siguiente() {
      const c = candidatos(); if (!c.length) return null;
      for (let k = 1; k <= orden.length; k++) { const id = orden[(cursor + k + orden.length) % orden.length]; if (c.includes(id)) return dar(id); }
      return dar(c[0]);
    },
    alAzar() {
      const c = candidatos(); if (!c.length) return null;
      return dar(c[Math.floor(azar() * c.length)]);
    },
    agregar(id) { if (!orden.includes(id)) orden.push(id); },
    quitar(id) {
      const i = orden.indexOf(id); if (i < 0) return { eraActual: false };
      orden.splice(i, 1); yaFue.delete(id);
      const eraActual = id === actual;
      if (eraActual) { actual = null; cursor = i - 1; } else if (i <= cursor) cursor--;
      return { eraActual };
    },
    reordenar(nuevo) { orden = nuevo.filter(id => orden.includes(id)); cursor = actual ? orden.indexOf(actual) : Math.min(cursor, orden.length - 1); },
    ids: () => [...orden],
    estado: () => ({ actual, ronda, total: orden.length, faltan: faltan(), pasaron: orden.filter(id => yaFue.has(id)) })
  };
}

// Pone los turnos al día con la lista de jugadores (quién entró, quién salió y en qué orden quedaron).
export function sincronizarTurnos(turnos, lista) {
  const vigentes = new Set(lista.map(j => j.id));
  let eraActual = false;
  for (const id of turnos.ids()) if (!vigentes.has(id) && turnos.quitar(id).eraActual) eraActual = true;
  for (const j of lista) turnos.agregar(j.id);
  turnos.reordenar(lista.map(j => j.id));
  return { eraActual };
}
