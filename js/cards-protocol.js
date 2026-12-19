export { nueva, aplicar, retirar, GAME } from "../games/fiesta-cards.js?v=18.5.2";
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
