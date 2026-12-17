import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  nueva,
  aplicar,
  participantes,
  vivos,
} from "../games/fiesta-cards.js?v=15.2.1";
const datos = JSON.parse(
  readFileSync(
    new URL("../data/content/fiesta-cards/mazo.json", import.meta.url),
  ),
);
const partidas = Number(process.argv[2] || 2800);
let semilla = 746,
  acciones = 0,
  max = 0,
  min = Infinity,
  duracion = 0;
const rng = () =>
  (semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0) / 4294967296;
for (let k = 0; k < partidas; k++) {
  const people = Array.from({ length: 2 + (k % 7) }, (_, i) => ({
    name: "P" + i,
    uid: "u" + i,
  }));
  let now = 0,
    m = nueva(
      ["normal", "fiesta", "adultos"][k % 3],
      people,
      now,
      "abc",
      datos,
      k % 2 === 0,
      rng,
    );
  while (m.state.phase !== "over") {
    const s = m.state;
    assert.ok(
      s.seq < 130 && s.hp.every((h) => Number.isInteger(h) && h >= 0 && h <= 3),
    );
    assert.ok(vivos(s).length >= 2);
    const cmd = { seq: s.seq, type: "timeout" };
    let i = -1;
    if (s.phase === "consent") {
      i = s.ready.length;
      cmd.type = "accept";
    }
    if (s.phase === "draw" && rng() > 0.15) {
      i = s.turn;
      cmd.type = "draw";
      now += 1500;
    }
    if (s.phase === "play") {
      const j = participantes(s).find((i) => !s.ready.includes(i));
      if (j != null && rng() > 0.08) {
        i = j;
        now = Math.max(now, s.start + 500) + Math.floor(rng() * 600);
        const t = s.card.tipo;
        cmd.type = "answer";
        cmd.data =
          t === "voto"
            ? vivos(s).find((x) => x !== i)
            : t === "fisica"
              ? s.turn
              : t === "memoria"
                ? m.key
                : t === "pulso"
                  ? 0
                  : Math.floor(rng() * s.card.options.length);
      }
    }
    if (i === -1) now = m.deadline;
    m = aplicar(m, i === -1 ? null : people[i].uid, cmd, now, rng);
    assert.ok(m);
    acciones++;
  }
  assert.equal(m.state.wins[m.state.winner], 2);
  max = Math.max(max, now);
  min = Math.min(min, now);
  duracion += now;
}
console.log({
  partidas,
  acciones,
  min,
  max,
  mediaSegundos: duracion / partidas / 1000,
});
