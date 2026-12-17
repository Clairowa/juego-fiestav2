import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leer, repartir, planDePartida } from "../js/sorteo.js?v=15.2.3";
const datos = JSON.parse(readFileSync("data/content/ruleta.json", "utf8"));
test("Sin sorteo en la primera ronda y una sola misión en parejas", () => {
  assert.deepEqual(repartir(["a", "b"], 1), { a: {}, b: {} });
  const p = repartir(["a", "b"], 2, () => 0.99);
  assert.equal(p.b.m2, "2-2-2-3-2");
  assert.deepEqual(p.a, {});
});
test("Sorteo en ronda 2 o 3, sin solapamiento y sin repetir hasta agotar el grupo", () => {
  for (let n = 2; n <= 15; n++) {
    const ids = Array.from({ length: n }, (_, i) => "u" + i);
    const p = repartir(ids, 100, () => 0.85);
    const ciclos = new Set();
    let fin = 1;
    for (let r = 2; r <= 100; r++) {
      const elegidos = ids.filter((id) => p[id]["m" + r]);
      if (!elegidos.length) continue;
      if (fin === 1) assert.equal(r, 3);
      assert.ok(r > fin);
      assert.equal(elegidos.length, n >= 6 ? 2 : 1);
      for (const id of elegidos) {
        if (ciclos.size === n) ciclos.clear();
        assert.ok(!ciclos.has(id));
        ciclos.add(id);
        fin = leer(p[id]["m" + r], datos, 1).fin;
      }
    }
  }
});
test("Límites de rareza, plazos y contenido en los tres niveles", () => {
  for (const [valor, tipo] of [
    [0, 0],
    [0.599, 0],
    [0.6, 1],
    [0.899, 1],
    [0.9, 2],
    [0.999, 2],
  ]) {
    const codigo = Object.values(repartir(["a", "b"], 10, () => valor))
      .flatMap(Object.values)
      .find((c) => /^[23]-/.test(c));
    for (const nivel of [1, 2, 3]) {
      const m = leer(codigo, datos, nivel);
      assert.equal(m.tipo, tipo);
      assert.equal(m.fin - m.inicio + 1, tipo + 2);
      assert.ok(m.reto && m.poder);
    }
  }
  for (const nivel of datos.niveles)
    for (const fila of nivel) {
      assert.equal(new Set(fila.retos).size, 4);
      assert.equal(new Set(fila.poderes).size, 3);
    }
  assert.equal(leer("2-4-4-0-0", datos, 1), undefined);
});
test("Cada misión y cada beneficio tienen texto propio entre niveles", () => {
  const filas = datos.niveles.flat();
  assert.equal(new Set(filas.flatMap((f) => f.retos)).size, 36);
  assert.equal(new Set(filas.flatMap((f) => f.poderes)).size, 27);
});

test("Una sola decisión por partida, con agendas vacías para todo el grupo si no hay misiones", () => {
  const ids = ["a", "b", "c", "d", "e", "f"];
  for (const total of [2, 3, 50]) {
    let llamadas = 0;
    const plan = planDePartida(ids, total, () => { llamadas++; return 0.4; });
    assert.equal(llamadas, 1);
    assert.deepEqual(Object.keys(plan), ids);
    for (const id of ids) assert.deepEqual(plan[id], {});
    const activo = planDePartida(ids, total, () => 0.399);
    assert.equal(ids.filter(id => activo[id].m2).length, 2);
  }
  assert.deepEqual(planDePartida(["a", "b"], 1, () => 0), { a: {}, b: {} });
});
