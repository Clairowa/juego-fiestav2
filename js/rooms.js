// Salas (Etapa 4): crear, unirse, presencia, salir, expulsar y relevo de anfitrión sobre Firebase Realtime Database.
// Estructura en la base:  rooms/{CODIGO}/meta    { host, state, created, game? }
//                         rooms/{CODIGO}/players/{uid} { name, character, online, joinedAt }
// Este archivo solo habla con Firebase; la pantalla vive en lobby.js. Se carga cuando se necesita una sala.
import { ref, set, update, get, remove, onValue, onDisconnect, serverTimestamp, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { connect, getDb, getUid } from "./firebase.js?v=17.1.2";
import { guardarSala, olvidarSala } from "./state.js?v=17.1.2";
import { paraSala } from "./characters.js?v=17.1.2";

import { MIN_JUGADORES, MAX_JUGADORES, MAX_NOMBRE, nombreUnico } from "./players.js?v=17.1.2";
export { MIN_JUGADORES, MAX_JUGADORES, MAX_NOMBRE, nombreUnico };
export const RELEVO_MS = 6000;
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ"; // sin I, L ni O para que no se confundan con 1 y 0

export class SalaError extends Error {
  constructor(code, detail = "") { super(detail || code); this.name = "SalaError"; this.code = code; }
}

export const miUid = getUid;
export const normalizarCodigo = txt => [...String(txt || "").toUpperCase()].filter(c => ALFABETO.includes(c)).join("").slice(0, 4);
const codigoAzar = () => Array.from({ length: 4 }, () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]).join("");
const esPermiso = e => !!e && (e.code === "PERMISSION_DENIED" || /permission[_ ]denied/i.test(e.message || ""));
const R = (codigo, sub = "") => ref(getDb(), `rooms/${codigo}${sub ? "/" + sub : ""}`);

// De objeto de Firebase a lista ordenada por llegada (el más antiguo primero).
export const ordenar = obj => Object.entries(obj || {})
  .map(([uid, j]) => ({ uid, name: j.name, character: j.character, online: j.online === true, offlineSince: typeof j.offlineSince === "number" ? j.offlineSince : null, joinedAt: typeof j.joinedAt === "number" ? j.joinedAt : Infinity }))
  .sort((a, b) => (a.joinedAt - b.joinedAt) || (a.uid < b.uid ? -1 : 1));

export const GRACIA_OFFLINE_MS = 15 * 60 * 1000;
const jugador = (perfil, nombre) => ({ name: nombre, character: paraSala(perfil.personaje), online: true, joinedAt: serverTimestamp() });

/* ---------- presencia: "en línea" mientras la página esté abierta ---------- */
let presencia = null;
function iniciarPresencia(codigo) {
  if (presencia?.codigo === codigo) return;
  if (presencia) {
    const anterior = presencia;
    anterior.dejar(); presencia = null;
    // Primero marcar ausente; no cancelar el aviso de desconexión si falla.
    update(anterior.jugadorRef, { online: false, offlineSince: serverTimestamp() }).catch(() => set(anterior.online, false)).then(() => Promise.allSettled([onDisconnect(anterior.online).cancel(), onDisconnect(anterior.jugadorRef).cancel()])).catch(() => {});
  }
  const db = getDb(), jugadorRef = ref(db, `rooms/${codigo}/players/${getUid()}`);
  const online = ref(db, `rooms/${codigo}/players/${getUid()}/online`);
  const actual = { codigo, online, jugadorRef, dejar: () => {} };
  presencia = actual;
  actual.dejar = onValue(ref(db, ".info/connected"), async snap => {
    if (snap.val() !== true || presencia !== actual) return;
    try {
      await onDisconnect(jugadorRef).update({ online: false, offlineSince: serverTimestamp() });
      if (presencia === actual) await update(jugadorRef, { online: true, offlineSince: null });
    } catch {
      // Compatibilidad si todavía están publicadas las reglas anteriores.
      try { await onDisconnect(online).set(false); if (presencia === actual) await set(online, true); } catch { /* ya no estamos en la sala */ }
    }
  });
}
export function detenerPresencia({ cancelar = true } = {}) {
  if (!presencia) return;
  const anterior = presencia; presencia = null; anterior.dejar();
  if (cancelar) Promise.allSettled([onDisconnect(anterior.online).cancel(), onDisconnect(anterior.jugadorRef).cancel()]);
}

/* ---------- crear, unirse, salir ---------- */
export async function crearSala(perfil, { juego = null, generarCodigo = codigoAzar } = {}) {
  await connect();
  const uid = getUid();
  let codigo = null;
  for (let i = 0; i < 6 && !codigo; i++) {
    const c = generarCodigo(), meta = { host: uid, state: "lobby", created: serverTimestamp() };
    if (juego) meta.game = juego;
    try { if ((await get(R(c, "meta"))).exists()) continue; await set(R(c, "meta"), meta); codigo = c; }
    catch (err) { if (!esPermiso(err)) throw err; } // código ya usado (las reglas no dejan pisarlo): se prueba otro
  }
  if (!codigo) throw new SalaError("reglas");
  try { await set(R(codigo, `players/${uid}`), jugador(perfil, perfil.nombre)); }
  catch (err) { try { await remove(R(codigo)); } catch { /* nada */ } throw esPermiso(err) ? new SalaError("reglas") : err; }
  iniciarPresencia(codigo);
  guardarSala(codigo);
  return codigo;
}

export async function unirseSala(codigoTxt, perfil) {
  const codigo = normalizarCodigo(codigoTxt);
  if (codigo.length !== 4) throw new SalaError("codigo-invalido");
  await connect();
  const uid = getUid();
  let meta, jugadores;
  try {
    meta = (await get(R(codigo, "meta"))).val();
    if (!meta) throw new SalaError("no-existe");
    jugadores = (await get(R(codigo, "players"))).val() || {};
  } catch (err) { throw esPermiso(err) ? new SalaError("reglas") : err; }
  if (jugadores[uid]) { // ya era parte de la sala: reconexión
    await set(R(codigo, `players/${uid}/online`), true);
  } else {
    if (meta.state !== "lobby") throw new SalaError("ya-empezo");
    if (Object.keys(jugadores).length >= MAX_JUGADORES) throw new SalaError("llena");
    const nombre = nombreUnico(perfil.nombre, Object.values(jugadores).map(j => j.name));
    try { await set(R(codigo, `players/${uid}`), jugador(perfil, nombre)); }
    catch (err) { throw esPermiso(err) ? new SalaError("no-pudo-entrar") : err; }
  }
  iniciarPresencia(codigo);
  guardarSala(codigo);
  return codigo;
}

export async function salirDeSala(codigo) {
  const anterior = presencia?.codigo === codigo ? presencia : null;
  if (anterior) detenerPresencia({ cancelar: false });
  const uid = getUid();
  let borrado = false;
  try {
    const meta = (await get(R(codigo, "meta"))).val();
    const otros = ordenar((await get(R(codigo, "players"))).val()).filter(j => j.uid !== uid);
    if (meta && meta.host === uid) {
      if (!otros.length) { await remove(R(codigo)); borrado = true; return; } // último en salir: la sala se borra
      await set(R(codigo, "meta/host"), (otros.find(j => j.online) || otros[0]).uid); // pasa el mando antes de irse
    }
    await remove(R(codigo, `players/${uid}`)); borrado = true;
  } catch (err) {
    console.warn("[Fiesta Party] No se pudo salir limpiamente de la sala:", err);
    try { await update(R(codigo, `players/${uid}`), { online: false, offlineSince: serverTimestamp() }); } catch { /* conservar onDisconnect */ }
  } finally {
    if (borrado && anterior && presencia?.codigo !== codigo) Promise.allSettled([onDisconnect(anterior.online).cancel(), onDisconnect(anterior.jugadorRef).cancel()]);
    olvidarSala();
  }
}

/* ---------- observar la sala ---------- */
// alCambiar({ meta, jugadores, yo, esAnfitrion }) en cada cambio; alSalir(motivo) si la sala se cerró o me sacaron.
export function observarSala(codigo, { alCambiar, alSalir }) {
  const db = getDb(), uid = getUid();
  let meta, crudos, cerrado = false;
  const emitir = () => {
    if (cerrado || meta === undefined || crudos === undefined) return;
    if (meta === null) { cerrado = true; alSalir("sala-cerrada"); return; }
    const jugadores = ordenar(crudos), yo = jugadores.find(j => j.uid === uid);
    if (!yo) { cerrado = true; alSalir("expulsado"); return; }
    alCambiar({ meta, jugadores, yo, esAnfitrion: meta.host === uid });
  };
  const fallo = () => { if (!cerrado) { cerrado = true; alSalir("sin-permiso"); } };
  const a = onValue(R(codigo, "meta"), s => { meta = s.val(); emitir(); }, fallo);
  const b = onValue(R(codigo, "players"), s => { crudos = s.val() || {}; emitir(); }, fallo);
  return () => { cerrado = true; a(); b(); };
}

/* ---------- anfitrión ---------- */
// Si el anfitrión se desconectó, los jugadores conectados se turnan para tomar su lugar, del más antiguo al más nuevo.
// Devuelve mi turno (0 = el primero), o -1 si el anfitrión está conectado o yo no puedo tomarlo.
export function rangoRelevo(meta, jugadores, uid) {
  const host = jugadores.find(j => j.uid === meta.host);
  if (host && host.online) return -1;
  return jugadores.filter(j => j.online && j.uid !== meta.host).findIndex(j => j.uid === uid);
}
export function candidatoRelevo(meta, jugadores) {
  const host = jugadores.find(j => j.uid === meta.host);
  if (host && host.online) return null;
  const c = jugadores.find(j => j.online && j.uid !== meta.host);
  return c ? c.uid : null;
}
// Vigila si hace falta un relevo y, cuando me toca el turno, toma el mando. Lo usan el lobby y la partida.
// Cada conectado espera un poco más que el anterior: si el primero no está mirando, lo hace el siguiente.
export function vigilarRelevo(codigo) {
  const uid = getUid();
  let timer = null, ultimo = null;
  return {
    revisar(est) {
      ultimo = est;
      const turno = rangoRelevo(est.meta, est.jugadores, uid);
      if (turno >= 0 && !timer) {
        timer = setTimeout(async () => {
          timer = null;
          if (ultimo && rangoRelevo(ultimo.meta, ultimo.jugadores, uid) >= 0) { try { await tomarAnfitrion(codigo); } catch { /* otro ya lo tomó */ } }
        }, RELEVO_MS + turno * RELEVO_MS / 2);
      } else if (turno < 0 && timer) { clearTimeout(timer); timer = null; }
    },
    detener() { clearTimeout(timer); timer = null; }
  };
}
export const fijarRondas = (codigo, n) => set(R(codigo, "meta/rounds"), n);

// Si por entrar dos a la vez en el último cupo se pasan de 15, sobran los últimos en llegar. El anfitrión nunca sobra.
export function exceso(jugadores, anfitrion) {
  const sobran = jugadores.length - MAX_JUGADORES;
  return sobran > 0 ? jugadores.filter(j => j.uid !== anfitrion).slice(-sobran).map(j => j.uid) : [];
}
export const tomarAnfitrion = codigo => set(R(codigo, "meta/host"), getUid());
export const elegirJuego = (codigo, id, intensidad) => update(R(codigo, "meta"),
  {game:id,phase:null,cardsMode:null,...(id==="fiesta-cards"||intensidad===3?{intensity:1}:{})});
export const expulsar = (codigo, uid) => remove(R(codigo, `players/${uid}`));

export const fijarAjustes = (codigo, opciones) => update(R(codigo, "meta"), { category: opciones.categoria, intensity: opciones.intensidad, rounds: null });

// Retira únicamente plazas desconectadas desde hace 15 min, durante el lobby.
export function jugadoresCaducados(est, ahora = Date.now()) {
  if (!est.esAnfitrion || est.meta.state !== "lobby") return [];
  return est.jugadores.filter(j => j.uid !== est.meta.host && !j.online && j.offlineSince != null && ahora - j.offlineSince >= GRACIA_OFFLINE_MS).map(j => j.uid);
}

// La transacción evita expulsar a quien se reconectó entre la lectura y la limpieza.
export async function expulsarCaducado(codigo, uid, ahora = Date.now()) {
  return runTransaction(R(codigo, `players/${uid}`), j =>
    j && j.online === false && typeof j.offlineSince === "number" && ahora - j.offlineSince >= GRACIA_OFFLINE_MS ? null : undefined,
    { applyLocally: false });
}

// Un único gesto efímero por participante. Nunca se envía la misión.
export function canalReacciones(codigo) {
  return (recibir, sinConexion, incluirPropia=false) => {
    const uid = getUid(), vistos = new Map();
    let inicial = true, nombres = {};
    const dejarJugadores = onValue(R(codigo, "players"), s => { nombres = s.val() || {}; }, sinConexion);
    const dejar = onValue(R(codigo, "reactions"), s => {
      for (const [id, gesto] of Object.entries(s.val() || {})) {
        if (!inicial && id !== uid && nombres[id]?.online && gesto.at > (vistos.get(id) || 0)) {
          recibir(gesto.icon, nombres[id].name,id,gesto.at);
        }
        vistos.set(id, gesto.at);
      }
      inicial = false;
    }, sinConexion);
    return {
      async enviar(icon) {
        const ruta=R(codigo, "reactions/" + uid);
        await set(ruta,{icon,at:serverTimestamp()});
        if(incluirPropia){
          const gesto=(await get(ruta)).val();
          if(gesto?.icon===icon) recibir(icon,"Tú",uid,gesto.at);
        }
      },
      cerrar() { dejar(); dejarJugadores(); }
    };
  };
}

// El lobby comprueba el permiso del propio jugador antes de ofrecer los modos nuevos.
export async function admiteMesa(codigo){
  try { await get(R(codigo,"mesa/vistas/"+getUid())); return true; }
  catch { return false; }
}

// Los gestos de espera no pueden contar para los eventos de una partida.
export function gestosSala(codigo, recibir, error) {
  const uid=getUid(), vistos=new Map();
  let inicial=true;
  const cerrar=onValue(R(codigo,"gestosSala"),snap=>{
    for(const [id,g] of Object.entries(snap.val() || {})){
      if(!inicial && id!==uid && g.at>(vistos.get(id)||0)) recibir(id,g.icon);
      vistos.set(id,g.at);
    }
    inicial=false;
  },error);
  return {cerrar,enviar:icon=>set(R(codigo,"gestosSala/"+uid),{icon,at:serverTimestamp()})};
}
