import { podioVivo } from "./podio.js?v=17.1.1";
import { compartir } from "./resumen.js?v=17.1.1";
import { barraSocial } from "./social.js?v=17.1.1";
import { el, conSvg } from "./dom.js?v=17.1.1";
import { svg, desdeSala } from "./characters.js?v=17.1.1";
import { ir } from "./navigation.js?v=17.1.1";
import { olvidarSala } from "./state.js?v=17.1.1";
import * as S from "./rooms.js?v=17.1.1";
import { conectarCards, reiniciarCards } from "./cards-online.js?v=17.1.1";
import { crearPantallaActiva } from "./wake-lock.js?v=17.1.1";
const node = (tag, cls, ...kids) => el(tag, { class: cls }, ...kids);
function avatar(p) {
  return conSvg(
    "span",
    { class: "fc-avatar", "aria-hidden": "true" },
    svg(desdeSala(p.character), p.name),
  );
}
import { participantes, GAME } from "../games/fiesta-cards.js?v=17.1.1";
const tipos = {
  voto: [
    "☝️",
    "Señalen",
    "La persona más votada pierde una vida. Sin autovoto.",
  ],
  ab: ["⚖️", "¿A o B?", "Una persona al azar de la minoría pierde una vida."],
  quiz: [
    "💡",
    "Pregunta exprés",
    "Elige la respuesta correcta. La rapidez desempata.",
  ],
  intruso: ["👀", "El intruso", "Toca el emoji diferente."],
  memoria: [
    "🧠",
    "Memoria",
    "Recuerda el número y escríbelo cuando desaparezca.",
  ],
  pulso: [
    "⏱️",
    "Buen pulso",
    "Pulsa cuando creas que ha pasado el tiempo indicado.",
  ],
  ruleta: ["🎡", "Ruleta", "El azar elige quién pierde una vida."],
  vida: [
    "💖",
    "Segunda oportunidad",
    "Recuperas una vida. Si tienes tres, recibes un escudo.",
  ],
  escudo: ["🛡️", "Escudo", "Tu próxima pérdida queda bloqueada."],
  fisica: [
    "🕺",
    "¡En movimiento!",
    "Quien sacó la carta marca el resultado o pasa.",
  ],
};
export function pintarCards(app, { codigo }, ctx) {
  const root = node("section", "fiesta"),
    stage = node("div", "mesa"),
    seats = node("div", "asientos"),
    clock = node("b", "tiempo"),
    msg = node("small", "aviso");
  const wake = crearPantallaActiva();
  let view,
    seq = -1,
    step = "",
    sent = false,
    confirm = false;
  const btn = (label, fn, cls = "") => {
    const b = el("button", { class: "fpaccion " + cls, type: "button" }, label);
    b.onclick = fn;
    return b;
  };
  const salir = btn("Salir", async () => {
    if (!confirm) {
      confirm = true;
      salir.textContent = "¿Seguro?";
      setTimeout(() => {
        confirm = false;
        salir.textContent = "Salir";
      }, 3500);
      return;
    }
    await S.salirDeSala(codigo);
    if (ctx.vigente()) ir("menu");
  });
  const audio = btn("", () => {
    window.fiestaSound?.toggle();
    audio.textContent = icono();
  });
  const icono = () => (window.fiestaSound?.enabled() ? "🔊" : "🔇");
  audio.textContent = icono();
  audio.ariaLabel = "Alternar sonido";
  const social = barraSocial({
    juego: GAME,
    contexto: ctx,
    canal: S.canalReacciones(codigo),
  });
  root.append(
    node("header", "cab", node("strong", "", "FIESTA CARDS"), audio, salir),
    seats,
    stage,
    msg,
    social.barra,
  );
  app.append(root);
  const error = () => {
    msg.textContent = "Problema de conexión. Intenta otra vez.";
    sent = false;
    step = "";
  };
  const volver = () => reiniciarCards(codigo).catch(error);
  function send(type, data = null) {
    if (sent) return;
    sent = true;
    step = "";
    msg.textContent = "";
    transport.send(view.p, type, data).catch(error);
    tick();
  }
  function tick() {
    if (!view || !ctx.vigente()) return;
    const { p, me, room } = view,
      now = transport.now(),
      left = Math.ceil((p.deadline - now) / 1000);
    const nombre = (i) => p.people[i].name;

    const t = p.card?.tipo,
      playing = p.phase === "play",
      before = playing && now < p.start;
    const cifra=t==="pulso" && playing && !before ? "●" : Math.max(0,left)+" s";
    if(clock.textContent!==cifra)clock.textContent=cifra;
    const key = [
      p.seq,
      before,
      sent,
      p.ready.includes(me),
      room.esAnfitrion,
    ].join("/");
    const ready = stage.querySelector(".listos");
    if (ready && ready.textContent!==p.ready.length+" listos") ready.textContent = p.ready.length + " listos";
    const rueda = stage.querySelector(".sorteo");
    if (rueda && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      rueda.textContent = nombre(
        p.hp.map((_, i) => i).filter((i) => p.hp[i])[
          Math.floor(now / 160) % p.hp.filter(Boolean).length
        ],
      );
    if (key === step) return;
    step = key;
    const end = ["over", "cancel"].includes(p.phase);
    const title = p.duel
      ? "DUELO FINAL · " +
        p.finalists.map((i) => nombre(i) + " " + p.wins[i]).join(" / ")
      : "Carta " +
        (p.n + (p.phase === "draw" ? 1 : 0)) +
        " · " +
        { normal: "Normal", fiesta: "Fiesta", adultos: "+18" }[p.mode];
    stage.replaceChildren(
      node("div", "franja", node("b", "", title), ...(end ? [] : [clock])),
    );
    const add = (...a) => stage.append(...a);
    const h = (txt) => node("h2", "", txt),
      line = (txt) => node("p", "", txt);
    if (end) {
      if (p.phase === "over")
        add(
          podioVivo([{name:nombre(p.winner),personaje:p.people[p.winner].character}]),
          h("¡Ganó " + nombre(p.winner) + "!"),
          line(
            "Duelo final · " + p.finalists.map((i) => p.wins[i]).join(" – "),
          ),
        );
      if (p.phase === "over") {
        if (p.fast)
          add(
            line(
              "⚡ Reflejos de oro · " +
                nombre(p.fast.id) +
                " · " +
                p.fast.ms +
                " ms",
            ),
          );
        if (p.firstGhost != null)
          add(line("👻 Primer fantasma · " + nombre(p.firstGhost)));
        if (p.revived.length)
          add(line("✨ De vuelta · " + p.revived.map(nombre).join(", ")));
        if (p.blocks.some(Boolean))
          add(
            line(
              "🛡️ Más bloqueos · " +
                nombre(p.blocks.indexOf(Math.max(...p.blocks))),
            ),
          );
      } else
        add(
          h("Partida cancelada"),
          line("Para jugar +18 todos deben aceptar."),
        );
      if (p.phase==="over") add(compartir("Fiesta Cards","¡Ganó "+nombre(p.winner)+"!",
        p.finalists.map(i=>nombre(i)+" · "+p.wins[i]+(p.wins[i]===1?" victoria":" victorias"))));
      if (room.esAnfitrion) add(btn("Volver a la sala", volver, "sol"));
      else add(line("Esperando al anfitrión…"));
      return;
    }
    if (p.phase === "consent") {
      add(
        h("Solo para adultos"),
        line(
          "Hay temas sexuales. Los shots son opcionales, también sin alcohol.",
        ),
      );
      if (!sent && !p.ready.includes(me))
        add(
          btn("Tengo 18 años o más y acepto", () => send("accept"), "sol"),
          btn("Cancelar", () => send("decline")),
        );
      add(node("small", "listos", p.ready.length + " listos"));
      return;
    }
    if (p.phase === "draw") {
      const mio = me === p.turn;
      add(h(mio ? "¡Es tu turno!" : "Le toca a " + nombre(p.turn)));
      const b = btn("FIESTA", () => send("draw"), "mazofp");
      b.disabled = !mio || sent;
      b.append(node("span", "", "PARTY"));
      add(
        b,
        line(
          mio
            ? "Toca el mazo para revelar la carta."
            : "La carta se revela automáticamente.",
        ),
      );
      if (p.duel) add(line("Gana dos pruebas para llevarte la corona."));
      else if (!p.hp[me])
        add(
          line(
            "👻 Sigues votando." +
              (!p.revived.includes(me) && !p.duel
                ? " Gana una prueba de habilidad para revivir."
                : ""),
          ),
        );
      return;
    }
    const [icon, label, hint] = tipos[t];
    if (p.phase === "result") {
      add(node("div", "dibujo", icon), h(p.note));
      if (p.lost !== null && p.mode !== "normal")
        add(line("Shot opcional · Con o sin alcohol. Puedes pasar."));
      return;
    }
    add(h(icon + " " + label), line(p.card.text || hint));
    if (p.card.text) add(node("small", "", hint));
    if (t === "ruleta") {
      add(node("strong", "sorteo", nombre(p.turn)));
      return;
    }
    const grupo = participantes(p);
    if (!grupo.length) return;
    if (t === "pulso") add(h(p.card.goal + " segundos"));
    if (before) {
      add(h(t === "memoria" ? p.card.code : "Prepárate…"));
      return;
    }
    const opciones = node("div", t === "intruso" ? "intrusos" : "elecciones");
    if (!grupo.includes(me))
      add(
        line(
          t === "fisica"
            ? "Decide " + nombre(p.turn)
            : "Mira el duelo y anima con reacciones.",
        ),
      );
    else if (sent || p.ready.includes(me)) add(h("✓ Recibido"));
    else if (t === "memoria") {
      const input = el("input", {
        inputmode: "numeric",
        maxlength: 3,
        placeholder: "···",
        "aria-label": "Número de memoria",
      });
      add(
        input,
        btn(
          "Confirmar",
          () => {
            if (/^\d{3}$/.test(input.value))
              send("answer", Number(input.value));
          },
          "sol",
        ),
      );
    } else if (t === "pulso")
      add(btn("¡AHORA!", () => send("answer", 0), "sol grande"));
    else if (["fisica", "voto"].includes(t)) {
      p.people.forEach((j, i) => {
        if (p.hp[i] && (t === "fisica" || i !== me))
          opciones.append(btn(j.name, () => send("answer", i)));
      });
      if (t === "fisica")
        opciones.append(btn("Pasar", () => send("answer", -1)));
    } else
      p.card.options.forEach((o, i) =>
        opciones.append(
          btn((t === "ab" ? (i ? "B · " : "A · ") : "") + o, () =>
            send("answer", i),
          ),
        ),
      );
    add(opciones, node("small", "listos", p.ready.length + " listos"));
  }
  const transport = conectarCards(codigo, {
    alCambiar: (v) => {
      if (!ctx.vigente()) return;
      const { p, me, room } = v;
      if (!p.hp || me < 0) {
        stage.textContent = "Crea una sala nueva con la versión actual.";
        return;
      }
      view = v;
      wake.actualizar(
        room.esAnfitrion && !["over", "cancel"].includes(p.phase),
      );
      if (seq !== p.seq) {
        seq = p.seq;
        sent = false;
        step = "";
        msg.textContent = "";
        social.barra.querySelector("dialog")?.close();
        social.actualizar(
          p.phase === "consent"
            ? []
            : [{ id: String(me), name: p.people[me].name }],
          codigo + p.match + me,
        );
        seats.replaceChildren(
          ...p.people.map((j, i) =>
            node(
              "div",
              i === p.turn ? "activo" : "",
              avatar(j),
              node("b", "", j.name),
              node(
                "span",
                "",
                p.hp[i]
                  ? "♥".repeat(p.hp[i]) + (p.shield[i] ? "🛡️" : "")
                  : "👻",
              ),
            ),
          ),
        );
        window.fiestaSound?.play(
          p.phase === "over"
            ? "final"
            : p.phase === "result"
              ? "resultado"
              : p.phase === "play" && p.card.tipo === "ruleta"
                ? "ruleta"
                : p.phase === "draw" && me === p.turn
                  ? "turno"
                  : "carta",
        );
      }
      tick();
    },
    alSalir: (motivo) => {
      if (!ctx.vigente()) return;
      if (motivo === "lobby") ir("lobby", { codigo }, { reemplazar: true });
      else {
        olvidarSala();
        S.detenerPresencia();
        ir("menu");
      }
    },
    alError: error,
  });
  const timer = setInterval(tick, 80);
  ctx.alSalir(() => {
    clearInterval(timer);
    wake.cerrar();
    transport.close();
  });
}
