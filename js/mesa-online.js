import { prepararEventos } from "./eventos-mesa.js?v=18.9.0";
import {
  ref,
  set,
  get,
  update,
  onValue,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb, getUid } from "./firebase.js?v=18.9.0";
import { alarma } from "./ciclo.js?v=18.9.0";
import { paquete, lectorMesa } from "./mesa-sync.js?v=18.9.0";
import { observarDesfase } from "./reloj-sala.js?v=18.9.0";
import { crear, mover } from "./mesa.js?v=18.9.0";
import { interfaz } from "./mesa-ui.js?v=18.9.0";
import { registrarOrden } from "./content-manager.js?v=18.9.0";
import { ir } from "./navigation.js?v=18.9.0";
import { observarSala, vigilarRelevo } from "./rooms.js?v=18.9.0";
import { desdeSala } from "./characters.js?v=18.9.0";
import { el } from "./dom.js?v=18.9.0";

const ruta = (c, p) => ref(getDb(), "rooms/" + c + "/" + p);
const cargar = async (m) =>
  (await import("../" + m.modulo + "?v=18.9.0")).default;
export async function iniciarMesa(codigo, modo, est, items, opciones) {
  if (!modo.modalidades.includes("online")) throw Error("Este juego es solo para un celular.");
  const j = await cargar(modo);
  const grupo = est.jugadores
    .filter((x) => x.online)
    .sort(
      (a, b) =>
        Number(b.uid === est.meta.host) - Number(a.uid === est.meta.host),
    );
  const s = crear(
    modo,
    grupo.map((x) => x.name),
    items,
    true,
    { ...opciones, eventos: await prepararEventos(modo) },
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
        await update(ruta(codigo, ""), { "meta/state": "lobby", mesa: null });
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
      esperando ||
      terminando ||
      desfase === undefined
    )
      return;
    const s = leer(estado);
    const { pedido } = estado;
    const ahoraMs = ahora();
    if (!pedido && !(s.end && s.end <= ahoraMs)) {
      if (s.end) reloj.hasta(s.end, procesar);
      return;
    }
    const vigente = pedido?.rev === s.rev;
    let next = mover(
      j,
      s,
      s.i,
      s.rev,
      vigente ? pedido.a : -1,
      vigente ? pedido.t : "",
      ahoraMs,
    );
    const err = typeof next === "string" ? next : null;
    if (err) next = { ...s, rev: s.rev + 1 };
    const lote = next ? paquete(j, next, estado) : { pedido: null };
    if (err) lote.errores = { [s.ids[s.i]]: err };
    esperando = true;
    update(ruta(codigo, "mesa"), lote).then(
      () => {
        esperando = false;
        if (
          next &&
          !err &&
          next.phase !== "fin" &&
          (!s.rev || next.pos !== s.pos)
        )
          registrarOrden([next.deck[next.pos % next.deck.length]]);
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
      if (est.esAnfitrion !== host) {
        reloj.parar();
        host = est.esAnfitrion;
        dejarMotor?.();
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
      if (ultimo?.fin) ver({...ultimo,anfitrion:host});
    },
    alSalir: () => ir("menu"),
  });
  const vistas = onValue(
    ruta(codigo, "mesa/vistas/" + uid),
    (snap) => {
      if (!activo || !snap.val()) return;
      ultimo = JSON.parse(snap.val());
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
    relevo.detener();
  });
}
