export { nueva, aplicar, GAME } from "../games/fiesta-cards.js?v=15.1.2";
export const encode = JSON.stringify,
  decode = (v) => (v?.body ? JSON.parse(v.body) : null);
export function vistas(m) {
  const header = { match: m.match, rev: m.rev, seq: m.state.seq };
  return {
    private: { ...header, body: encode(m) },
    public: {
      ...header,
      body: encode({ ...header, ...m.state, deadline: m.deadline }),
    },
  };
}
