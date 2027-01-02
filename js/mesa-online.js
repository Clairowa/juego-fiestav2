import { prepararEventos } from "./eventos-mesa.js?v=20.5.0";
import {
  ref,
  set,
  get,
  update,
  serverTimestamp,
  onValue,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb, getUid } from "./firebase.js?v=20.5.0";
import { alarma } from "./ciclo.js?v=20.5.0";
import { paquete, lectorMesa } from "./mesa-sync.js?v=20.5.0";
import { observarDesfase } from "./reloj-sala.js?v=20.5.0";
import { crear, mover, suplir, cartasMostradas } from "./mesa.js?v=20.5.0";
import { interfaz } from "./mesa-ui.js?v=20.5.0";
import { registrarOrden } from "./content-manager.js?v=20.5.0";
import { ir } from "./navigation.js?v=20.5.0";
import { observarSala, detenerPresencia, vigilarRelevo } from "./rooms.js?v=20.5.0";
import { desdeSala } from "./characters.js?v=20.5.0";
import { el } from "./dom.js?v=20.5.0";

const ruta = (c, p) => ref(getDb(), "rooms/" + c + "/" + p);
const cargar = async (m) =>
  (await import("../" + m.modulo + "?v=20.5.0")).default;
export async function iniciarMesa(codigo, modo, est, items, opciones) {
  if (!modo.modalidades.includes("online")) throw Error("Este juego es solo para un celular.");
  const j = await cargar(modo);
  const grupo = est.jugadores
    .filter((x) => x.online)
    .sort(
      (a, b) =>
        Number(b.uid === est.meta.host) - Number(a.uid === est.meta.host),
    );
  // Con reglas anteriores conservamos la partida por voz hasta que se publiquen.
  let escrito = false;
  if (j.intentos) {
    try { await get(ruta(codigo, "intentosDibujo")); escrito = true; }
    catch (e) { if (!/permission[_ ]denied/i.test(e.code || e.message)) throw e; }
  }
  const s = crear(
    modo,
    grupo.map((x) => x.name),
    items,
    true,
    { ...opciones, escrito, eventos: await prepararEventos(modo) },
  );
  s.inicioPartida = Date.now();
  s.ids = grupo.map((x) => x.uid);
  const meta = (await get(ruta(codigo, "meta"))).val();
  if (
    meta.state !== "lobby" ||
    meta.host !== getUid() ||
    meta.game !== modo.id ||
    meta.category !== est.meta.category ||
    meta.intensity !== est.meta.intensity
  )
    throw Error("Cambió la sala");
  await update(ruta(codigo, ""), {
    mesa: paquete(j, s),
    ...(escrito ? { intentosDibujo: null } : {}),
    meta: { ...meta, state: "question" },
  });
}
export async function jugarMesa(app, codigo, modo, contexto, creada) {
  const j = await cargar(modo);
  if (!contexto.vigente()) return;
  const uid = getUid(),
    relevo = vigilarRelevo(codigo);
  let host = false,
    dejarMotor,
    esperando = false,
    activo = true,
    estado,
    ultimo,
    terminando = false;
  const ausencias = new Map();
  let participantes;
  let dejarIntentos, pendientes, enviando = false;
  const aviso = el("p", { role: "status" });
  const error = () => {
    aviso.textContent =
      "No se pudo sincronizar la partida. Vuelve a entrar en la sala.";
  };
  let desfase;
  const ahora = () => Date.now() + (desfase ?? 0);
  const reloj = alarma(ahora);
  const leer = lectorMesa();
  const retratos = Object.create(null);
  const reserva = j.reservaPrivada?.();
  const ver = interfaz(
    app,
    modo,
    contexto,
    false,
    async (rev, a, t) => {
      if (a === "adivinar") {
        if (!activo || ultimo?.actor || !ultimo?.chat || ultimo.chat.inicio !== rev || ahora() >= ultimo.clock)
          throw Error("Turno cerrado");
        enviando = true;
        try {
          await set(ruta(codigo, "intentosDibujo/" + uid), {inicio:rev, texto:t, at:serverTimestamp()});
        } finally {
          enviando = false;
          if (host) procesar();
        }
        return;
      }
      if (rev !== ultimo?.rev || !ultimo.actor) return;
      const fase = ultimo.fase;
      const accion = reserva ? reserva.preparar(ultimo, a, t) : { a, t };
      await set(ruta(codigo, "mesa/pedido"), { rev, ...accion });
      if (fase === "publica" || fase === "confirma") reserva?.olvidar();
    },
    async () => {
      if (!host) {
        ir("menu");
        return;
      }
      terminando = true;
      reloj.parar();
      try {
        await update(ruta(codigo, ""), {
          "meta/state": "lobby", mesa: null,
          ...(modo.id==="paranoia" && ultimo?.adultos ? {"meta/intensity":1} : {}),
          ...(dejarIntentos ? {intentosDibujo:null} : {})
        });
      } catch {
        terminando = false;
        procesar();
        error();
      }
    },
    retratos,
    ahora, j, [], codigo+"/"+creada,
  );
  app.append(aviso);
  // Un cambio de Firebase o el vencimiento despiertan al anfitrión.
  // Durante una escritura se conserva la última instantánea recibida.
  function procesar() {
    reloj.parar();
    if (
      !activo ||
      !host ||
      !estado?.motor ||
      esperando || enviando ||
      terminando ||
      desfase === undefined
    )
      return;
    const s = leer(estado);
    if (s.escrito && !dejarIntentos) {
      dejarIntentos = onValue(ruta(codigo, "intentosDibujo"), snap => {
        pendientes = snap.val() || {};
        queueMicrotask(procesar);
      }, error);
    }
    if (s.escrito && !pendientes) return;
    const entradas = Object.keys(pendientes || {});
    const { pedido } = estado;
    const ahoraMs = ahora();
    const turno = s.ids[s.i];
    if (participantes && !participantes.has(turno) && !ausencias.has(turno)) ausencias.set(turno,ahoraMs);
    const desconexion = ausencias.get(turno);
    const limite = s.end || (desconexion != null && s.phase!=="fin" ? desconexion+30000 : 0);
    if (!entradas.length && !pedido && !(limite && limite <= ahoraMs)) {
      if (limite) reloj.hasta(limite, procesar);
      return;
    }
    const vigente = pedido?.rev === s.rev;
    // Cada persona tiene su propio buzón. Los trazos no invalidan mensajes simultáneos.
    let next = !pedido && !s.end && desconexion != null ? suplir(j,s,uid,ahoraMs)
      : entradas.length ? j.intentos(s, pendientes, ahoraMs) : mover(
      j,
      s,
      s.i,
      s.rev,
      vigente ? pedido.a : -1,
      vigente ? pedido.t : "",
      ahoraMs,
    );
    // Un acierto puede invalidar un pase que ya iba en camino. Confirma su
    // revisión para que la cola de trazos siga avanzando en ese dispositivo.
    if (!next && vigente && s.chat) next = { ...s, rev: s.rev + 1 };
    const err = typeof next === "string" ? next : null;
    if (err) next = { ...s, rev: s.rev + 1 };
    const lote = next ? paquete(j, next, estado) : { pedido: null };
    if (err) lote.errores = { [s.ids[s.i]]: err };
    const cambios = {};
    if (entradas.length && next.phase === "dibujar") {
      delete lote.pedido;
      for (const id of entradas) cambios["intentosDibujo/" + id] = null;
    } else if (entradas.length || (s.chat && next && !next.chat)) {
      cambios.intentosDibujo = null;
    }
    for (const [clave, valor] of Object.entries(lote)) cambios["mesa/" + clave] = valor;
    esperando = true;
    update(ruta(codigo, ""), cambios).then(
      () => {
        esperando = false;
        if (next && !err) registrarOrden(cartasMostradas(j,s,next));
        procesar();
      },
      () => {
        esperando = false;
        if (!activo || !host || terminando) return;
        error();
        reloj.hasta(ahora() + 3000, procesar);
      },
    );
  }
  const dejarHora = observarDesfase((ms) => {
    if (!activo || ms === desfase) return;
    desfase = ms;
    procesar();
  }, error);
  const parar = observarSala(codigo, {
    alCambiar: (est) => {
      if (!activo) return;
      if (est.meta.state === "lobby") {
        terminando = true;
        reloj.parar();
        ir("lobby", { codigo }, { reemplazar: true });
        return;
      }
      relevo.revisar(est);
      if (j.ausencia) {
        participantes = new Set(est.jugadores.map(x=>x.uid));
        for (const jugador of est.jugadores) {
          if (jugador.online || jugador.uid===uid) ausencias.delete(jugador.uid);
          else if (!ausencias.has(jugador.uid)) ausencias.set(jugador.uid,jugador.offlineSince ?? ahora());
        }
        if (host && est.esAnfitrion) procesar();
      }
      if (est.esAnfitrion !== host) {
        reloj.parar();
        host = est.esAnfitrion;
        dejarMotor?.();
        dejarIntentos?.();
        dejarIntentos = pendientes = undefined;
        estado = null;
        if (host)
          dejarMotor = onValue(
            ruta(codigo, "mesa"),
            (snap) => {
              estado = snap.val();
              procesar();
            },
            error,
          );
      }
      const lista = est.jugadores
        .slice()
        .sort(
          (a, b) =>
            Number(b.uid === est.meta.host) - Number(a.uid === est.meta.host),
        );
      for (const x of lista) retratos[x.name] = desdeSala(x.character);
      const ausentes = est.jugadores.filter((x) => !x.online);
      aviso.textContent = ausentes.length
        ? "Sin conexión · " + ausentes.map((x) => x.name).join(", ")
        : "";
      if (j.ausencia && ausentes.length) aviso.textContent += " · Se pasa su turno tras 30 s sin conexión.";
      if (ultimo?.fin) ver({...ultimo,anfitrion:host});
    },
    alSalir: () => ir("menu"),
  });
  const vistas = onValue(
    ruta(codigo, "mesa/vistas/" + uid),
    (snap) => {
      if (!activo || !snap.val()) return;
      ultimo = JSON.parse(snap.val());
      if (ultimo.chat) ultimo.chat.mio = ultimo.chat.aciertos.find(x => x.uid === uid)?.puntos;
      ver({... (reserva ? reserva.mostrar(ultimo) : ultimo), anfitrion:host});
    },
    error,
  );
  const errores = onValue(
    ruta(codigo, "mesa/errores/" + uid),
    (snap) => {
      aviso.textContent = snap.val() || "";
    },
    error,
  );

  contexto.alSalir(() => {
    activo = false;
    reserva?.olvidar();
    reloj.parar();
    dejarHora();
    parar();
    vistas();
    errores();
    dejarMotor?.();
    dejarIntentos?.();
    relevo.detener();
    if (j.ausencia && !terminando) {
      // Mantener la plaza para reingresar incluso al volver con Atrás.
      detenerPresencia({cancelar:false});
      update(ruta(codigo,"players/"+uid), {online:false, offlineSince:serverTimestamp()})
        .catch(()=>set(ruta(codigo,"players/"+uid+"/online"),false)).catch(()=>{});
    }
  });
}
