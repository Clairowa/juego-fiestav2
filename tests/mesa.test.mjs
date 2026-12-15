import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crear, mover, pantalla } from "../js/mesa.js?v=14.5.0";
import { filtrar } from "../js/content-manager.js?v=14.5.0";
import imp from "../games/el-impostor.js?v=14.5.0";
import bomba from "../games/bomba-de-palabras.js?v=14.5.0";
import conoce from "../games/cuanto-me-conoces.js?v=14.5.0";
import tabu from "../games/palabra-prohibida.js?v=14.5.0";

const leer = (f) =>
  JSON.parse(readFileSync(new URL("../data/" + f + ".json", import.meta.url)));
const modos = leer("games").modos.filter((x) => x.mesa);
function nuevo(j, n, online = true) {
  const m = modos.find(
    (x) =>
      x.id ===
      new Map([
        [imp, "el-impostor"],
        [bomba, "bomba-de-palabras"],
        [conoce, "cuanto-me-conoces"],
        [tabu, "palabra-prohibida"],
      ]).get(j),
  );
  const items = leer("content/" + m.id + "/mazo").items.filter(
    (i) => i.intensity === 1,
  );
  return crear(
    m,
    Array.from({ length: n }, (_, i) => "J" + i),
    items,
    online,
  );
}
const paso = (j, s, a = 0, t = "", now = 0) =>
  mover(j, s, s.i, s.rev, a, t, now);
test("Rangos de jugadores y suficientes cartas en cada filtro", () => {
  assert.equal(modos.length, 4);
  for (const m of modos) {
    const d = leer("content/" + m.id + "/mazo").items;
    for (const categoria of ["pareja", "amigos", "fiesta"])
      for (const intensidad of [1, 2]) {
        const cartas = filtrar(d, { categoria, intensidad, jugadores: m.max });
        assert.ok(cartas.length >= m.max);
        assert.ok(cartas.every((x) => x.intensity === intensidad));
      }
    for (const n of [m.min - 1, m.max + 1])
      assert.throws(() => crear(m, Array(n), d, false));
  }
});
test("Los roles y votos son privados. Segunda vuelta por mayoría y desempate restringido", () => {
  let s = paso(imp, nuevo(imp, 4, false));
  for (let i = 0; i < 4; i++) {
    assert.equal(pantalla(imp, s, (i + 1) % 4).note, undefined);
    assert.ok(
      !JSON.stringify(pantalla(imp, s, (i + 1) % 4)).includes(s.deck[0].text),
    );
    s = paso(imp, s);
  }
  for (let i = 0; i < 4; i++) s = paso(imp, s);
  for (const v of [0, 1, 0, 0]) s = paso(imp, s, v);
  assert.equal(s.lap, 2);
  for (let i = 0; i < 5; i++) s = paso(imp, s);
  for (const v of [0, 0, 0, 1]) {
    assert.ok(!imp.vista(s).buttons.includes(s.names[s.i]));
    s = paso(imp, s, v);
  }
  assert.deepEqual(s.pool, [0, 1]);
  s = paso(imp, s);
  for (const a of [0, 0, 0, 1]) s = paso(imp, s, a);
  assert.match(s.result, /Segundo empate/);
});
test("Impostor descubierto puede acertar o rendirse. Camuflado, doble y sorpresa", () => {
  const s = paso(imp, nuevo(imp, 6), 2);
  assert.equal(new Set(s.spies).size, 2);
  s.phase = "adivina";
  assert.match(paso(imp, s, 0, s.deck[0].text.toUpperCase()).result, /Acierto/);
  assert.match(paso(imp, s, 1).result, /grupo/);
  const c = paso(imp, nuevo(imp, 4), 1);
  c.i = c.spies[0];
  assert.ok(imp.vista(c).note.includes(c.deck[0].par));
  c.phase = "voto";
  c.spies = c.pool = [0, 1, 2, 3];
  c.i = 3;
  c.votes = [1, 0, 0];
  assert.match(paso(imp, c).result, /Todos/);
});
test("Bomba: dos vidas, no se repiten respuestas, gana el último. Plazo oculto", () => {
  let s = paso(bomba, paso(bomba, nuevo(bomba, 2)));
  assert.ok(s.end >= 20000 && s.end <= 45000);
  assert.equal(pantalla(bomba, s).clock, undefined);
  assert.equal(mover(bomba, s, 1, s.rev, 0, "pan"), undefined);
  assert.equal(mover(bomba, s, 0, s.rev - 1, 0, "pan"), undefined);
  s = paso(bomba, s, 0, "café");
  assert.equal(typeof paso(bomba, s, 0, "CAFE"), "string");
  for (let i = 0; i < 3; i++) {
    s = paso(bomba, s, 0, "otro", s.end);
    if (i !== 2) s = paso(bomba, s);
  }
  assert.equal(s.phase, "fin");
  assert.equal(s.lives[s.i], 1);
});
test("Conoces: predicciones ocultas, aciertos, pases y protagonistas equitativos", () => {
  let s = paso(conoce, nuevo(conoce, 3));
  for (let i = 0; i < 3; i++) {
    assert.equal(s.i, i);
    if (i === 1) {
      s = paso(conoce, s, conoce.vista(s).buttons.length - 1);
    } else {
      s = paso(conoce, s);
      assert.ok(!Object.hasOwn(pantalla(conoce, s), "answer"));
      s = paso(conoce, s);
      s = paso(conoce, s, 1);
    }
    assert.equal(s.phase, "revela");
    s = paso(conoce, s);
  }
  assert.equal(s.phase, "fin");
  assert.deepEqual(s.points, [1, 1, 0]);
});
test("Palabra prohibida: privacidad, anulación, dos pases y alternancia cada 45 segundos", () => {
  let s = paso(tabu, nuevo(tabu, 5));
  for (let k = 0; k < 4; k++) {
    s = paso(tabu, s);
    assert.equal(s.i, k);
    assert.equal(s.end, 45000);
    assert.ok(
      !JSON.stringify(pantalla(tabu, s, (s.i + 1) % 5)).includes(
        s.deck[s.pos].text,
      ),
    );
    const p = s.pos;
    s = paso(tabu, s, 0, s.deck[s.pos].evitar[0]);
    assert.equal(s.pos, p + 1);
    s = paso(tabu, s, 3);
    s = paso(tabu, s, 3);
    assert.ok(!tabu.vista(s).buttons.includes("Pasar"));
    s = paso(tabu, s, 1);
    s = paso(tabu, s, 1, "", 45000);
  }
  assert.equal(s.phase, "fin");
  assert.deepEqual(s.points, [2, 2]);
});
test("Marcadores públicos sin filtrar las cartas, el rol o las predicciones", () => {
  const reloj = paso(tabu, paso(tabu, nuevo(tabu, 4)));
  const invitado = pantalla(tabu, reloj, 1);
  assert.equal(invitado.prohibidas, undefined);
  assert.deepEqual(invitado.panel.equipos, [
    [0, 2],
    [1, 3],
  ]);
  assert.equal(pantalla(tabu, reloj, 0).prohibidas.length, 5);
  let s = paso(conoce, nuevo(conoce, 3));
  s = paso(conoce, s, 0);
  assert.equal(pantalla(conoce, s).panel, undefined);
  s = paso(conoce, paso(conoce, s, 0), 1);
  assert.deepEqual(pantalla(conoce, s).panel.valores, [0, 1, 0]);
  assert.deepEqual(pantalla(conoce, s).panel.aciertos, ["J1"]);
  const b = paso(bomba, nuevo(bomba, 3));
  assert.deepEqual(pantalla(bomba, b).panel.valores, [2, 2, 2]);
  const i = paso(imp, nuevo(imp, 4));
  assert.equal(pantalla(imp, i, 1).panel, undefined);
  i.phase = "fin";
  i.result = "Final";
  assert.deepEqual(pantalla(imp, i, 1).panel.indices, i.spies);
});
