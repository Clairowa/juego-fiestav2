export { nueva, aplicar, retirar, GAME } from "../games/fiesta-cards.js?v=18.9.0";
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
