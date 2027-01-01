import * as anonimo from "./de-quien-es.js?v=20.2.0";

function opciones(s) {
  return s.deck[s.pos].personas ? s.names : s.deck[s.pos].opciones;
}
export function vista(s) {
  const c = s.deck[s.pos];
  switch (s.phase) {
    case "inicio":
      return {
        title: "¿Quién conoce mejor al grupo?",
        note: "Preguntas · Adivina la elección del protagonista. Un punto por acierto." +
          (s.orden ? "\n¿De quién es? · Escriban en secreto y adivinen quién escribió cada respuesta. +1 por acertar o despistar a la mayoría." : "\n¿De quién es? requiere al menos tres personas."),
        buttons: s.orden ? ["Preguntas", "¿De quién es?"] : ["Preguntas"],
      };
    case "confirma":
      return {
        privado: true,
        title: "Predicciones cerradas",
        note: c.text,
        buttons: [...opciones(s), "Pasar"],
      };
    case "secreto":
    case "predice":
      return {
        sobre: s.protagonista ?? s.pos,
        privado: true,
        title:
          s.phase === "secreto"
            ? "Tu respuesta secreta"
            : "¿Qué eligió " + s.names[s.protagonista ?? s.pos] + "?",
        note: c.text + (s.online && s.phase === "secreto" ? "\nTu elección se queda en este celular. Al cerrar las predicciones, toca Revelar. Si recargas, tendrás que pasar." : ""),
        buttons: [...opciones(s), "Pasar"],
      };
    case "revela":
      return {
        title:
          s.names[s.protagonista ?? s.pos] +
          (s.pass ? " pasó" : " eligió «" + opciones(s)[s.answer] + "»"),
        panel: {
          tipo: "puntos",
          valores: s.points,
          aciertos: s.pass ? [] : s.hits,
        },
        note: s.pass
          ? "Pregunta omitida"
          : s.hits.length
            ? "¡Un punto por acierto!"
            : "Nadie acertó esta vez",
        buttons: [
          (s.protagonista ?? s.pos) + 1 === s.names.length ? "Ver final" : "Siguiente protagonista",
        ],
      };
    case "fin": {
      const max = Math.max(...s.points);
      const top = s.names.filter((_, i) => s.points[i] === max);
      return {
        title:
          top.length === s.names.length
            ? "¡Empate total!"
            : top.length > 1
              ? "¡Empate en la cima!"
              : "¡Ganó " + top[0] + "!",
        panel: { tipo: "puntos", valores: s.points },
      };
    }
    default:
      return anonimo.vista(s);
  }
}
export function actuar(s, a, t) {
  const n = s.names.length;
  s.protagonista ??= s.pos;
  switch (s.phase) {
    case "inicio":
      s.points = s.names.map(() => 0);
      if (a === 1) return anonimo.iniciar(s);
      delete s.orden;
      s.pos = s.deck.findIndex(c => c.type === "personal");
      s.protagonista = 0;
      s.phase = "secreto";
      break;
    case "secreto":
      if (s.online) s.predicciones = [];
      else s.answer = a;
      s.hits = [];
      s.pass = a === opciones(s).length;
      if (s.pass) s.phase = "revela";
      else {
        s.phase = "predice";
        s.i = (s.i + 1) % n;
      }
      break;
    case "predice":
      if (s.predicciones) s.predicciones[s.i] = a;
      else if (a === s.answer) {
        s.points[s.i]++;
        s.hits.push(s.names[s.i]);
      }
      s.i = (s.i + 1) % n;
      if (s.i === s.protagonista) s.phase = s.predicciones ? "confirma" : "revela";
      break;
    case "confirma":
      s.pass = a === opciones(s).length;
      if (!s.pass) {
        s.answer = a;
        s.predicciones.forEach((voto, i) => {
          if (voto === a) {
            s.points[i]++;
            s.hits.push(s.names[i]);
          }
        });
      }
      delete s.predicciones;
      s.phase = "revela";
      break;
    case "revela":
      delete s.predicciones;
      delete s.answer;
      if (++s.protagonista === n) {
        s.phase = "fin";
        s.i = 0;
      } else {
        do s.pos = (s.pos + 1) % s.deck.length;
        while (s.deck[s.pos].type !== "personal");
        s.i = s.protagonista;
        s.phase = "secreto";
      }
      break;
    default:
      return anonimo.actuar(s, a, t);
  }
}
// Una reserva por celular y partida. Nunca se serializa en mesa ni en el navegador.
export function reservaPrivada() {
  let borrador = "", eleccion;
  function olvidar() {
    borrador = "";
    eleccion = undefined;
  }
  return {
    olvidar,
    preparar(v, a, texto) {
      const t = texto.trim();
      if (v.fase === "escribe") {
        borrador = a === 0 ? t : "";
        return { a: a === 0 && !t ? 1 : a, t: borrador ? "listo" : "" };
      }
      if (v.fase === "secreto") {
        const pasa = a === v.buttons.length - 1;
        eleccion = pasa ? undefined : a;
        return { a: pasa ? a : 0, t: "" };
      }
      if (v.fase === "confirma") {
        return { a: !a && eleccion !== undefined ? eleccion : v.buttons.length - 1, t: "" };
      }
      return { a, t: v.fase === "publica" && !a ? t : "" };
    },
    mostrar(v) {
      if (v.fin || v.fase === "revela") olvidar();
      if (v.actor && v.fase === "escribe") return { ...v, campo: "Tu respuesta (80 caracteres)" };
      if (v.actor && v.fase === "publica") {
        return { ...v, borrador, buttons: ["Publicar sin nombre", "Retirar respuesta"] };
      }
      if (v.actor && v.fase === "confirma") {
        const respuesta = v.buttons[eleccion];
        return { ...v, buttons: respuesta ? ["Revelar · " + respuesta, "Pasar"] : ["Pasar"],
          note: respuesta ? v.note : "Ya no está la elección en este celular. Pasa sin puntuar." };
      }
      return v;
    },
  };
}
export default { vista, actuar, reservaPrivada };
