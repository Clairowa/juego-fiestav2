import {leerDesfase} from "./reloj-sala.js?v=19.9.0";
import {planDePartida} from "./sorteo.js?v=19.9.0";
// Transporte en línea (Etapa 6): la partida vive en Firebase y todos los celulares ven lo mismo.
//   rooms/{CODIGO}/meta   { host, state: lobby|question|results|final, q, order:[ids], rounds, endsAt, game, contentVersion, ... }
//   rooms/{CODIGO}/votes/{q}/{uid} = respuesta de ese jugador (lista de ids)
import { ref, set, get, update, onValue, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb, getUid } from "./firebase.js?v=19.9.0";
import { ordenar } from "./rooms.js?v=19.9.0";
import { desdeSala } from "./characters.js?v=19.9.0";
import { firma } from "./content-manager.js?v=19.9.0";

const R = (codigo, sub) => ref(getDb(), `rooms/${codigo}/${sub}`);
const en = (obj, k) => obj == null ? undefined : (Array.isArray(obj) ? obj[k] : obj[k]); // Firebase devuelve lista u objeto según las claves
const lista = v => Array.isArray(v) ? v : Object.values(v || {});
const esPermiso = e => !!e && (e.code === "PERMISSION_DENIED" || /permission[_ ]denied/i.test(e.message || ""));

export async function leerMeta(codigo) { return (await get(R(codigo, "meta"))).val(); }

// El anfitrión empieza la partida: un solo cambio atómico de la sala. Fija el orden de las preguntas (por id) y la versión del contenido.
export async function iniciarPartidaOnline(codigo, meta, { participantes, ids, rondas, grupo, version, segundos, turno }) {
  const desfase = await leerDesfase(), uid = getUid();
  if(participantes && rondas/grupo>=2){
    const plan=planDePartida(participantes,rondas/grupo);
    const lote=Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    const secretos=Object.fromEntries(participantes.map(id=>{
      const limites={};
      for(const [key,valor] of Object.entries(plan[id])){
        const [inicio,fin]=valor.split("-").map(Number);
        limites[key]={desde:(inicio-1)*grupo,hasta:fin*grupo-1};
      }
      return [id,{lote,primera:ids[0],agenda:plan[id],limites}];
    }));
    try {await update(R(codigo,""),{secretos,hazanas:null});}
    catch(e){if(!esPermiso(e))throw e;}
  }
  const resultado = await runTransaction(R(codigo, "meta"), actual => {
    if (!actual || actual.state !== "lobby" || actual.host !== uid ||
      ["host", "game", "rounds"].some(k => actual[k] !== meta[k]) || (actual.category ?? "amigos") !== (meta.category ?? "amigos") || (actual.intensity ?? 1) !== (meta.intensity ?? 1)) return;
    // El mazo de Verdad o reto guarda dos cartas por turno. Su longitud es la
    // fuente del total. rounds conserva el umbral de Shot y admite hasta 50.
    return { ...actual, category: meta.category ?? "amigos", intensity: meta.intensity ?? 1,
      state: "question", q: 0, order: ids, rounds: Math.min(50, rondas), contentVersion: version,
      ...(turno ? { turn: turno, phase: "vr:" + grupo } : {}), endsAt: Date.now() + desfase + segundos * 1000 };
  }, { applyLocally: false });
  if (!resultado.committed) throw new Error("La sala cambió antes de iniciar.");
}

// items: TODOS los ítems del modo (no solo los filtrados), para encontrar cualquier id que venga en la sala.
export async function crearTransporteOnline(codigo, { items, juego }) {
  const turnos = juego.tipoRespuesta === "turno";
  const uid = getUid(), desfase = await leerDesfase(), ahora = () => Date.now() + desfase;
  const porId = new Map(items.map(i => [i.id, i])), version = firma(items);
  let meta, jugadoresCrudos, votos, ultimaMeta = null, salvavidas = turnos ? undefined : {}, gastando = false, avanzando = false, reiniciando = false;
  const escuchas = new Set();

  // Firebase entrega una nueva instantánea al cambiar players. Un voto no cambia los retratos.
  let origen, participantes, jugadores;
  // El relevo visible y el avance del anfitrión consultan el mismo orden.
  function proximo(m) {
    const grupo = origen === jugadoresCrudos ? participantes : ordenar(jugadoresCrudos);
    const pos = grupo.findIndex(j => j.uid === m.turn);
    for (let i = 1; i <= grupo.length; i++) {
      const j = grupo[(pos + i) % grupo.length];
      if (j.online) return j.uid;
    }
    return m.host;
  }
  function foto() {
    if (origen !== jugadoresCrudos) {
      origen = jugadoresCrudos;
      participantes = ordenar(origen);
      jugadores = participantes.map(j => ({ id: j.uid, name: j.name, personaje: desdeSala(j.character), online: j.online }));
    }
    const sala = { meta, jugadores: participantes };
    const fase = { lobby: "lobby", question: "pregunta", results: "resultados", final: "final" }[meta.state] || "lobby";
    const base = { modalidad: "online", fase, jugadores, yo: uid, esAnfitrion: meta.host === uid, ahora, sala };
    if (fase === "lobby") return base;
    const order = lista(meta.order), total = turnos ? order.length / 2 : meta.rounds || order.length;
    const grupo = Number(meta.phase?.split(":")[1]);
    if (turnos && (!Number.isInteger(grupo) || grupo < 2 || grupo > 15 || !total || total % grupo)) return {...base, error:"version"};
    // Si el contenido de este celular no coincide con el del anfitrión (página en caché), no se puede jugar bien.
    if (meta.contentVersion !== version || order.some(id => !porId.has(id)) || (turnos && (!meta.turn || order.length !== total*2 || order.some((id,i) => porId.get(id)?.type !== (i%2 ? "dare" : "truth"))))) return { ...base, error: "version" };
    if (order.some(id => porId.get(id).intensity !== (meta.intensity ?? 1))) return { ...base, error: "version" };
    const q = meta.q || 0, hechas = fase === "final" ? total : q;
    const pareja = i => order.slice(i*2,i*2+2).map(id => porId.get(id));
    // Conservar los votos de esta foto aunque se consulte el historial más tarde.
    const recibidos = votos;
    const respuestas = i => en(recibidos, i) || {};
    let historial;
    const usos = Object.values(salvavidas?.[meta.turn] || {});
    const dado = usos.find(u=>u.q===q)?.dado || null;
    const ultimoShot = i => turnos && Object.values(salvavidas).some(usos => usos[total > 10 ? 2 : 1]?.q === i);
    const propias = turnos ? { [meta.turn]: respuestas(q)[meta.turn] } : respuestas(q);
    return { ...base, q, total, ultimoShot: ultimoShot(q), defensa: meta.phase === "defensa" ? meta.endsAt : null, item: turnos ? juego.elegir(propias, pareja(q)) : porId.get(order[q]), ...(turnos ? { grupo, pareja: pareja(q), turno: meta.turn, siguiente: fase === "resultados" && q + 1 < total ? proximo(meta) : null, salvavidas: Math.max(0,(total>10?2:1)-usos.length), dado } : {}), finaliza: meta.endsAt, respuestas: propias,
      get historial() { return historial ??= Array.from({ length: hechas }, (_, i) => ({ q: i, ultimoShot: ultimoShot(i), item: turnos ? juego.elegir(respuestas(i), pareja(i)) : porId.get(order[i]), respuestas: respuestas(i) })); } };
  }
  let pendiente = false;
  const emitir = () => {
    if (pendiente) return;
    pendiente = true;
    queueMicrotask(() => {
      pendiente = false;
      if (!escuchas.size || !meta || jugadoresCrudos === undefined || !Object.hasOwn(jugadoresCrudos, uid) || votos === undefined || salvavidas === undefined) return;
      ultimaMeta = meta;
      const f = foto(); escuchas.forEach(fn => fn(f));
    });
  };

  return {
    modalidad: "online", ahora,
    suscribir(fn, { alSalir } = {}) {
      escuchas.add(fn);
      let cerrado = false;
      const salir = m => { if (!cerrado) { cerrado = true; escuchas.delete(fn); alSalir && alSalir(m); } };
      const a = onValue(R(codigo, "meta"), s => { meta = s.val(); if (meta === null) return salir("sala-cerrada"); emitir(); }, () => salir("sin-permiso"));
      const b = onValue(R(codigo, "players"), s => { jugadoresCrudos = s.val() || {}; if (!(uid in jugadoresCrudos)) return salir("expulsado"); emitir(); }, () => salir("sin-permiso"));
      const c = onValue(R(codigo, "votes"), s => { votos = s.val() || {}; emitir(); }, () => salir("sin-permiso"));
      const d = turnos ? onValue(R(codigo, "salvavidas"), s => {salvavidas=s.val() || {}; emitir();}, () => salir("sin-permiso")) : ()=>{};
      return () => { cerrado = true; escuchas.delete(fn); a(); b(); c(); d(); };
    },
    responder: (resp, qEsperada = ultimaMeta?.q) => {
      if (!ultimaMeta || ultimaMeta.state !== "question" || ultimaMeta.q !== qEsperada || votos?.[qEsperada]?.[uid] !== undefined)
        return Promise.reject(new Error("La ronda ha cambiado."));
      const f = foto();
      if (f.error || !juego.validar(resp, f) || (turnos && f.dado)) return Promise.reject(new Error("Respuesta inválida."));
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
    // El anfitrión revela con una transacción; el resto solo según las reglas de cada modo.
    async revelar(qEsperada = ultimaMeta?.q) {
      const m = ultimaMeta;
      if (!m || m.state !== "question" || m.q !== qEsperada) return;
      if (turnos && uid !== m.host && uid !== m.turn) return;
      if (uid === m.host) {
        await runTransaction(R(codigo, "meta"), actual => {
          if (!actual || actual.host !== uid || actual.state !== "question" || actual.q !== qEsperada || actual.endsAt !== m.endsAt) return;
          return { ...actual, state: "results" };
        }, { applyLocally: false });
      } else {
        try { await set(R(codigo, "meta/state"), "results"); }
        catch (e) { if (!esPermiso(e) || turnos) throw e; }
      }
    },
    async defender(q) {
      if (juego.id !== "quien-es-mas-probable") return;
      await runTransaction(R(codigo, "meta"), m => {
        if (!m || m.q !== q || m.host !== uid || m.state !== "results" || m.phase === "defensa") return;
        return { ...m, phase: "defensa", endsAt: ahora() + 20000 };
      }, {applyLocally: false});
    },
    // El anfitrión avanza exactamente la ronda que está viendo.
    async siguiente(qEsperada = ultimaMeta?.q) {
      const m = ultimaMeta;
      if (avanzando || !m || m.state !== "results" || m.q !== qEsperada || uid !== m.host) return;
      avanzando = true;
      try {
        const turno = turnos ? proximo(m) : null;
        await runTransaction(R(codigo, "meta"), actual => {
          if (!actual || actual.host !== uid || actual.state !== "results" || actual.q !== qEsperada || actual.endsAt !== m.endsAt) return;
          const total = turnos ? lista(actual.order).length / 2 : actual.rounds || lista(actual.order).length;
          if (actual.q + 1 >= total) return { ...actual, state: "final" };
          return { ...actual, ...(turnos ? { turn: turno } : { phase: null }), state: "question", q: actual.q + 1, endsAt: ahora() + juego.segundos * 1000 };
        }, { applyLocally: false });
      } finally { avanzando = false; }
    },
    // Solo el anfitrión: vuelve todos al lobby (sirve para "jugar otra vez" y para terminar la partida).
    async reiniciar() {
      const m = ultimaMeta;
      if (reiniciando || !m || m.host !== uid || m.state === "lobby") return;
      reiniciando = true;
      const base = { host: m.host, state: "lobby", created: m.created };
      if (m.category) base.category = m.category; if (m.intensity) base.intensity = m.intensity === 3 ? 1 : m.intensity;
      if (m.game) base.game = m.game; if (m.rounds) base.rounds = turnos ? lista(m.order).length / 2 / Number(m.phase.split(":")[1]) : m.rounds;
      try { await update(ref(getDb(), `rooms/${codigo}`), { meta: base, votes: null, salvavidas: null }); }
      finally { reiniciando = false; }
    }
  };
}

export function canalMisiones(codigo){
 const uid=getUid();
 return {
   async privado(){return (await get(R(codigo,"secretos/"+uid))).val()},
   escuchar(fn,error){return onValue(R(codigo,"hazanas"),s=>fn(s.val()||{}),error)},
   async disponible(id){return (await get(R(codigo,"players/"+id+"/online"))).val() === true},
   cumplir(clave,valor){return set(R(codigo,"hazanas/"+uid+"/"+clave),valor)}
 };
}

// Los marcadores solo indican participación. Un no añade un veto sin autor
// en la misma escritura. Firebase comprueba el veto sin exponerlo a clientes.
export function consultaPrivada(codigo, finPregunta) {
  const ruta = "consultas/" + finPregunta;
  const nodo = sub => R(codigo, ruta + "/" + sub);
  return {
    observar(inicio, marcas, error) {
      const a = onValue(nodo("inicio"), s => inicio(s.val()), error);
      const b = onValue(nodo("marcas"), s => marcas(s.val() || {}), error);
      return () => { a(); b(); };
    },
    iniciar: () => set(nodo("inicio"), { ".sv": "timestamp" }),
    votar: acepta => update(R(codigo,ruta), {
      ["marcas/" + getUid()]: true, ...(acepta ? {} : { veto: true }),
    }),
    // Solo una confirmación del servidor permite mostrar el nombre.
    confirmar: () => set(nodo("cierre"), true),
  };
}
