import { limpia, azar } from "../js/mesa.js?v=20.3.0";
function candidatos(s) {
  return s.pool.filter((i) => i !== s.i);
}
function arranca(s, phase) {
  Object.assign(s, { phase, i: 0, votes: [] });
}
function terminar(s, msg, grupoGano=false) {
  s.grupoGano = grupoGano;
  s.phase = "fin";
  s.result = msg;
  s.i = 0;
}
export function vista(s) {
  const {
    phase: p,
    i,
    names: n,
    spies = [],
    deck: [card],
  } = s;
  const malo = spies.includes(i);
  const clues = s.clues?.join(" · ");
  switch (p) {
    case "inicio":
      return {
        title: "Elige la partida",
        note: "Una o dos vueltas. La segunda necesita mayoría. Doble impostor desde 6 jugadores. Descubran a uno para llegar a la última oportunidad. Con sorpresa hay un 10 % de que todos sean impostores.",
        buttons: [
          "Clásico",
          "Camuflado",
          ...(n.length >= 6 ? ["Doble impostor"] : []),
          "Clásico + sorpresa",
        ],
      };
    case "rol":
      return {
        privado: true,
        title: malo ? "Eres impostor" : "Eres del grupo",
        note: malo
          ? s.tipo === "Camuflado"
            ? "Tu pista es " + card.par
            : "Improvisa sin conocer la palabra."
          : "Tu palabra es " + card.text,
        buttons: ["Ocultar y continuar"],
      };
    case "pista":
      return {
        title: "Pistas · vuelta " + s.lap,
        efecto:{numero:s.count+1,total:n.length},
        note: clues || "Di una pista en voz alta. Evita la palabra secreta.",
        campo: s.online ? "Escribe tu pista" : null,
        buttons: [s.online ? "Enviar pista" : "Ya di mi pista"],
      };
    case "extra":
      return {
        privado: true,
        title: "¿Otra vuelta de pistas?",
        note: "Solo hay una vuelta extra si más de la mitad la pide.",
        buttons: ["Sí, otra vuelta", "Ir al debate"],
      };
    case "debate":
      return {
        title: "¡Debatan!",
        note: [clues, "¿Quién está improvisando?"].filter(Boolean).join("\n"),
        buttons: ["Abrir votación"],
      };
    case "voto":
      return {
        title: s.tie ? "Desempate" : "¿Quién es el impostor?",
        privado: true,
        note: s.tie ? "Elige solo entre quienes empataron. Otro empate salva al impostor." : "Vota en secreto. No puedes elegirte.",
        efecto:{candidatos:candidatos(s)},
        buttons: candidatos(s).map((k) => n[k]),
      };
    case "empate":
      return {
        title: "¡Empate!",
        panel: { tipo: "sospechosos", indices: s.pool },
        buttons: ["Votar de nuevo"],
      };
    case "adivina":
      return {
        title: "¡Te descubrieron!",
        note: "Última oportunidad para salvar al equipo impostor.",
        campo: "Adivina la palabra",
        buttons: ["Comprobar", "Rendirme"],
      };
    case "fin":
      return {
        title: s.result,
        panel: { tipo: "revelacion", indices: spies, palabra: card.text,
          ganadores: spies.length===n.length ? [] :
            n.flatMap((_,i)=>spies.includes(i)!==s.grupoGano ? [i] : []) },
      };
  }
}
export function actuar(s, a, text) {
  const n = s.names.length;
  switch (s.phase) {
    case "inicio": {
      s.tipo = vista(s).buttons[a];
      const uno = azar(n);
      s.spies =
        s.tipo === "Clásico + sorpresa" && Math.random() < 0.1
          ? s.names.map((_, i) => i)
          : s.tipo === "Doble impostor"
            ? [uno, (uno + 1 + azar(n - 1)) % n]
            : [uno];
      s.lap = 1;
      s.clues = [];
      arranca(s, "rol");
      break;
    }
    case "rol":
      if (++s.i === n) {
        s.first = azar(n);
        s.i = s.first;
        s.count = 0;
        s.phase = "pista";
      }
      break;
    case "pista":
      if (s.online) {
        if (limpia(text).includes(limpia(s.deck[0].text)))
          return "Da otra pista.";
        s.clues.push(s.names[s.i] + ": " + text);
      }
      s.i = (s.i + 1) % n;
      if (++s.count === n) arranca(s, s.lap === 1 ? "extra" : "debate");
      break;
    case "extra":
      s.votes.push(a);
      if (++s.i === n) {
        if (s.votes.filter((x) => !x).length > n / 2) {
          s.lap = 2;
          s.phase = "pista";
          s.count = 0;
          s.i = (s.first + 1) % n;
        } else arranca(s, "debate");
      }
      break;
    case "debate":
      s.pool = s.names.map((_, i) => i);
      arranca(s, "voto");
      break;
    case "empate":
      arranca(s, "voto");
      break;
    case "voto": {
      s.votes.push(candidatos(s)[a]);
      if (++s.i < n) break;
      s.i = 0;
      if (s.spies.length === n) return terminar(s, "¡Todos eran impostores!");
      const conteo = (k) => s.votes.filter((x) => x === k).length;
      const max = Math.max(...s.pool.map(conteo));
      s.pool = s.pool.filter((k) => conteo(k) === max);
      if (s.pool.length > 1) {
        if (s.tie) return terminar(s, "Segundo empate · ganan los impostores");
        s.tie = true;
        s.phase = "empate";
        break;
      }
      s.i = s.pool[0];
      if (!s.spies.includes(s.i))
        return terminar(
          s,
          "Acusaron a " + s.names[s.i] + " · gana el bando impostor",
        );
      s.phase = "adivina";
      break;
    }
    case "adivina": {
      const acierto = !a && limpia(text) === limpia(s.deck[0].text);
      terminar(s, acierto ? "¡Acierto! Gana el bando impostor" : "¡Gana el grupo!", !acierto);
      break;
    }
  }
}
export default { vista, actuar };
