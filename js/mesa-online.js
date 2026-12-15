import {
  ref,
  set,
  get,
  update,
  onValue,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getDb, getUid } from "./firebase.js?v=14.1.0";
import { crear, pantalla, mover } from "./mesa.js?v=14.1.0";
import { interfaz } from "./mesa-ui.js?v=14.1.0";
import { registrarOrden } from "./content-manager.js?v=14.1.0";
import { ir } from "./navigation.js?v=14.1.0";
import { observarSala, vigilarRelevo } from "./rooms.js?v=14.1.0";
import { desdeSala } from "./characters.js?v=14.1.0";
import { el } from "./dom.js?v=14.1.0";

const ruta = (c, p) => ref(getDb(), "rooms/" + c + "/" + p);
const cargar = async (m) =>
  (await import("../" + m.modulo + "?v=14.1.0")).default;
function paquete(j, s) {
  return {
    motor: JSON.stringify(s),
    alarma: !!s.end,
    turn: s.ids[s.i],
    rev: s.rev,
    vistas: Object.fromEntries(
      s.ids.map((uid, i) => [uid, JSON.stringify(pantalla(j, s, i))]),
    ),
  };
}
export async function iniciarMesa(codigo, modo, est, items) {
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
  );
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
export async function jugarMesa(app, codigo, modo, contexto) {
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
  const retratos = Object.create(null);
  const ver = interfaz(
    app,
    modo,
    contexto,
    false,
    async (rev, a, t) => {
      await set(ruta(codigo, "mesa/pedido"), { rev, a, t });
    },
    async () => {
      if (!host) {
        ir("menu");
        return;
      }
      terminando = true;
      try {
        await update(ruta(codigo, ""), { "meta/state": "lobby", mesa: null });
      } catch {
        terminando = false;
        error();
      }
    },
    retratos,
  );
  app.append(aviso);
  function procesar() {
    if (!activo || !host || !estado || esperando || terminando) return;
    const { motor, pedido } = estado;
    if (!pedido && !estado.alarma) return;
    const s = JSON.parse(motor);
    if (!pedido && !(s.end && s.end <= Date.now())) return;
    let next = mover(j, s, s.i, s.rev, pedido?.a ?? -1, pedido?.t ?? "");
    if (!next) return;
    const err = typeof next === "string" ? next : null;
    if (err) next = { ...s, rev: s.rev + 1 };
    const lote = paquete(j, next);
    if (err) lote.errores = { [s.ids[s.i]]: err };
    esperando = true;
    set(ruta(codigo, "mesa"), lote)
      .then(() => {
        if (!err && next.phase !== "fin")
          registrarOrden([next.deck[next.pos % next.deck.length]]);
      })
      .catch(error)
      .finally(() => (esperando = false));
  }
  const parar = observarSala(codigo, {
    alCambiar: (est) => {
      if (!activo) return;
      if (est.meta.state === "lobby") {
        ir("lobby", { codigo }, { reemplazar: true });
        return;
      }
      relevo.revisar(est);
      if (est.esAnfitrion !== host) {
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
      if (ultimo?.fin) ver(ultimo);
    },
    alSalir: () => ir("menu"),
  });
  const vistas = onValue(
    ruta(codigo, "mesa/vistas/" + uid),
    (snap) => {
      if (!activo || !snap.val()) return;
      ultimo = JSON.parse(snap.val());
      ver(ultimo);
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
  const reloj = setInterval(procesar, 150);
  contexto.alSalir(() => {
    activo = false;
    clearInterval(reloj);
    parar();
    vistas();
    errores();
    dejarMotor?.();
    relevo.detener();
  });
}
