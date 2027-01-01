import { jugable, colores } from "../games/fiesta-cards.js?v=20.4.0";
export { nueva, aplicar, retirar, GAME } from "../games/fiesta-cards.js?v=20.4.0";
export const encode = JSON.stringify,
  decode = (v) => (v?.body ? JSON.parse(v.body) : null);

export function vistas(m) {
  const header = { match: m.match, rev: m.rev, seq: m.state.seq };
  const hands = {};
  m.state.people.forEach(({uid}, i) => {
    if (m.state.handRev[i] === m.rev) hands[uid] = {...header, body:encode(m.hands[i])};
  });
  return {
    private: { ...header, body: encode(m) },
    public: { ...header, body: encode({ ...header, ...m.state, deadline: m.deadline }) },
    hands
  };
}

export function manoActual(p, me, hand) {
  if (hand?.match !== p.match || hand.rev !== p.handRev?.[me]) return null;
  return decode(hand);
}

// Compara únicamente el descarte y los recuentos públicos.
export function sonidoCartas(previa,p,me) {
  if (p.phase === "over") return p.winner === me ? "final" : "fin";
  if (p.phase !== "play") return null;
  if (previa?.match !== p.match) return "robo";
  if (previa.seq === p.seq) return null;
  if (previa.top.id === p.top.id)
    return p.counts.some((n,i)=>n>previa.counts[i]) && p.counts.length===previa.counts.length ? "robo" : null;
  if (p.debt) return "ataque";
  return ["bloqueo","giro"].includes(p.top.valor) ? p.top.valor : "carta";
}

// Solo necesita el descarte público y la mano de este dispositivo.
export function guiaMano(p, me, cartas) {
  const turno = p.turn === me;
  const opciones = new Set(turno ? cartas.filter(c => jugable(p,c)).map(c => c.id) : []);
  const puedeRobar = turno && (!!p.debt || !opciones.size);
  const accion = !turno ? "Juega " + p.people[p.turn].name :
    p.debt ? (opciones.size ? "Acumula o roba " : "Te toca robar ") + p.debt :
    opciones.size ? "Tu turno · Elige una carta" : "Toca el mazo para robar";
  const pista = p.debt ? (turno && !opciones.size ? "No tienes un + para responder" : "Se acumulan +2, +4 y +5") :
    turno && !opciones.size ? "Robas hasta poder jugar" :
    p.top.valor === "giro" ? "Giro · cambia el sentido" :
    p.top.valor === "bloqueo" ? "Bloqueo · salta a una persona" :
    "Combina con " + colores[p.top.color] + " o con " + p.top.valor;
  return { turno, opciones, puedeRobar, accion, pista };
}

// Se deriva del descarte y los conteos públicos, nunca de una mano ajena.
export function jugadaVisible(previa, p) {
  if (!previa || previa.match!==p.match || previa.seq+1!==p.seq || p.phase!=="play" ||
      previa.people.length!==p.people.length) return;
  const i=previa.turn, n=p.people.length;
  const autor=p.people[i].name;
  if (previa.top.id===p.top.id) {
    const robo=p.counts[i]-previa.counts[i];
    if (robo>0) return {tipo:"robo",indice:i,marca:"+"+robo,
      texto:autor+" robó "+robo+(p.turn===i?" y sigue jugando":"")};
  } else if (p.debt) {
    return {tipo:"ataque",indice:p.turn,marca:"+"+p.debt,
      texto:autor+" lanzó "+p.top.valor+" · "+p.people[p.turn].name+" recibe +"+p.debt};
  } else if (p.top.valor==="bloqueo") {
    const k=(i+previa.direction+n)%n;
    return {tipo:"bloqueo",indice:k,marca:"⊘",texto:autor+" bloqueó a "+p.people[k].name};
  } else if (p.top.valor==="giro") {
    return {tipo:"giro",indice:p.turn,marca:p.direction===1?"↻":"↺",
      texto:autor+(n===2?" giró y repite turno":" cambió el sentido")};
  } else if (p.counts[i]===1) {
    return {tipo:"ultima",indice:i,marca:"1",texto:"¡A "+autor+" le queda una carta!"};
  }
}
