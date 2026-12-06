// Transporte en línea (Etapa 6): la partida vive en Firebase y todos los celulares ven lo mismo.
//   rooms/{CODIGO}/meta   { host, state: lobby|question|results|final, q, order:[ids], rounds, endsAt, game, contentVersion, ... }
//   rooms/{CODIGO}/votes/{q}/{uid} = respuesta de ese jugador (lista de ids)
import { ref, set, get, remove, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb, getUid } from "./firebase.js";
import { ordenar } from "./rooms.js";
import { desdeSala } from "./characters.js";
import { firma } from "./content-manager.js";

const R = (codigo, sub) => ref(getDb(), `rooms/${codigo}/${sub}`);
const en = (obj, k) => obj == null ? undefined : (Array.isArray(obj) ? obj[k] : obj[k]); // Firebase devuelve lista u objeto según las claves
const lista = v => Array.isArray(v) ? v : Object.values(v || {});
const esPermiso = e => !!e && (e.code === "PERMISSION_DENIED" || /permission[_ ]denied/i.test(e.message || ""));

function leerDesfase() {
  return new Promise((res, reject) => {
    const dejar = onValue(
      ref(getDb(), ".info/serverTimeOffset"),
      s => {
        res(s.val() || 0);
        queueMicrotask(() => dejar());
      },
      reject
    );
  });
}

export async function leerMeta(codigo) { return (await get(R(codigo, "meta"))).val(); }

// El anfitrión empieza la partida: un solo cambio atómico de la sala. Fija el orden de las preguntas (por id) y la versión del contenido.
export async function iniciarPartidaOnline(codigo, meta, { ids, rondas, version, segundos, turno }) {
  const desfase = await leerDesfase();
  await set(R(codigo, "meta"), { ...meta, state: "question", q: 0, order: ids, rounds: rondas, contentVersion: version, ...(turno ? { turn: turno } : {}), endsAt: Date.now() + desfase + segundos * 1000 });
}

// items: TODOS los ítems del modo (no solo los filtrados), para encontrar cualquier id que venga en la sala.
export async function crearTransporteOnline(codigo, { items, juego }) {
  const turnos = juego.tipoRespuesta === "turno";
  const uid = getUid(), desfase = await leerDesfase(), ahora = () => Date.now() + desfase;
  const porId = new Map(items.map(i => [i.id, i])), version = firma(items);
  let meta, jugadoresCrudos, votos, ultimaMeta = null, salvavidas = turnos ? undefined : {}, gastando = false;
  const escuchas = new Set();

  function foto() {
    const sala = { meta, jugadores: ordenar(jugadoresCrudos) };
    const jugadores = sala.jugadores.map(j => ({ id: j.uid, name: j.name, personaje: desdeSala(j.character), online: j.online }));
    const fase = { lobby: "lobby", question: "pregunta", results: "resultados", final: "final" }[meta.state] || "lobby";
    const base = { modalidad: "online", fase, jugadores, yo: uid, esAnfitrion: meta.host === uid, ahora, sala };
    if (fase === "lobby") return base;
    const order = lista(meta.order), total = meta.rounds || order.length;
    // Si el contenido de este celular no coincide con el del anfitrión (página en caché), no se puede jugar bien.
    if (meta.contentVersion !== version || order.some(id => !porId.has(id)) || (turnos && (!meta.turn || order.length !== total*2 || order.some((id,i) => porId.get(id)?.type !== (i%2 ? "dare" : "truth"))))) return { ...base, error: "version" };
    const q = meta.q || 0, hechas = fase === "final" ? total : q;
    const pareja = i => order.slice(i*2,i*2+2).map(id => porId.get(id));
    const respuestas = i => en(votos,i) || {};
    const usos = Object.values(salvavidas?.[meta.turn] || {});
    const dado = usos.find(u=>u.q===q)?.dado || null;
    const propias = turnos ? { [meta.turn]: respuestas(q)[meta.turn] } : respuestas(q);
    return { ...base, q, total, item: turnos ? juego.elegir(propias, pareja(q)) : porId.get(order[q]), ...(turnos ? { pareja: pareja(q), turno: meta.turn, salvavidas: Math.max(0,(total>10?2:1)-usos.length), dado } : {}), finaliza: meta.endsAt, respuestas: propias,
      historial: Array.from({ length: hechas }, (_, i) => ({ q: i, item: turnos ? juego.elegir(respuestas(i), pareja(i)) : porId.get(order[i]), respuestas: respuestas(i) })) };
  }
  const emitir = () => { if (meta === undefined || jugadoresCrudos === undefined || votos === undefined || salvavidas === undefined) return; ultimaMeta = meta; const f = foto(); escuchas.forEach(fn => fn(f)); };

  return {
    modalidad: "online", ahora,
    suscribir(fn, { alSalir } = {}) {
      escuchas.add(fn);
      let cerrado = false;
      const salir = m => { if (!cerrado) { cerrado = true; alSalir && alSalir(m); } };
      const a = onValue(R(codigo, "meta"), s => { meta = s.val(); if (meta === null) return salir("sala-cerrada"); emitir(); }, () => salir("sin-permiso"));
      const b = onValue(R(codigo, "players"), s => { jugadoresCrudos = s.val() || {}; if (!(uid in jugadoresCrudos)) return salir("expulsado"); emitir(); }, () => salir("sin-permiso"));
      const c = onValue(R(codigo, "votes"), s => { votos = s.val() || {}; emitir(); }, () => salir("sin-permiso"));
      const d = turnos ? onValue(R(codigo, "salvavidas"), s => {salvavidas=s.val() || {}; emitir();}, () => salir("sin-permiso")) : ()=>{};
      return () => { cerrado = true; escuchas.delete(fn); a(); b(); c(); d(); };
    },
    responder: resp => {
      if (turnos && (foto().dado || !juego.validar(resp,foto()) || votos?.[ultimaMeta.q]?.[uid] !== undefined)) return Promise.reject(new Error("Turno inválido"));
      return set(R(codigo, `votes/${ultimaMeta.q}/${uid}`), resp);
    },
    async salvavidas(qEsperada) {
      const f = foto();
      if (gastando || !turnos || f.error || f.fase !== "pregunta" || f.turno !== uid || f.q !== qEsperada || f.dado || !f.salvavidas) return;
      gastando = true;
      try {
        const slot = Object.keys(salvavidas[uid] || {}).length + 1;
        await set(R(codigo, `salvavidas/${uid}/${slot}`), {q:f.q,dado:1+Math.floor(Math.random()*3)});
      } finally {gastando=false;}
    },
    // Cualquier jugador puede pasar de "votando" a "resultados" (las reglas lo permiten); si dos lo hacen a la vez, gana el primero.
    async revelar() { if (turnos && (ultimaMeta.state !== "question" || (uid !== ultimaMeta.host && uid !== ultimaMeta.turn))) return; try { await set(R(codigo, "meta/state"), "results"); } catch (e) { if (!esPermiso(e)) throw e; } },
    // Solo el anfitrión: siguiente pregunta, o el final si era la última.
    async siguiente() {
      const m = ultimaMeta, total = m.rounds || lista(m.order).length;
      if (turnos && (m.state !== "results" || uid !== m.host)) return;
      if ((m.q || 0) + 1 >= total) return set(R(codigo, "meta"), { ...m, state: "final" });
      const jugadores = ordenar(jugadoresCrudos);
      const pos = jugadores.findIndex(j => j.uid === m.turn);
      const turno = jugadores.map((_,i) => jugadores[(pos+i+1)%jugadores.length]).find(j => j.online)?.uid || m.host;
      return set(R(codigo, "meta"), { ...m, ...(turnos ? { turn: turno } : {}), state: "question", q: (m.q || 0) + 1, endsAt: ahora() + juego.segundos * 1000 });
    },
    // Solo el anfitrión: vuelve todos al lobby (sirve para "jugar otra vez" y para terminar la partida).
    async reiniciar() {
      const m = ultimaMeta, base = { host: m.host, state: "lobby", created: m.created };
      if (m.category) base.category = m.category; if (m.intensity) base.intensity = m.intensity;
      if (m.game) base.game = m.game; if (m.rounds) base.rounds = m.rounds;
      await remove(R(codigo, "votes"));
      if (turnos) await remove(R(codigo, "salvavidas"));
      await set(R(codigo, "meta"), base);
    }
  };
}
