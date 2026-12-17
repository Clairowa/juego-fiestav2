import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recuento } from "../js/reacciones.js?v=15.2.1";
test("Mayoría estricta para grupos de dos a quince", () => {
  for (let n = 2; n <= 15; n++) {
    const ids = Array.from({ length: n }, (_, i) => i);
    const votos = new Map();
    for (const id of ids) {
      votos.set(id, { icon: 1, at: 0 });
      assert.equal(recuento(votos, ids, 300).ganador, id + 1 > n / 2 ? 1 : -1);
    }
  }
});
test("Cambio de reacción, desconexión y caducidad", () => {
  const votos = new Map([
    [1, { icon: 1, at: 0 }],
    [2, { icon: 1, at: 0 }],
  ]);
  assert.equal(recuento(votos, [1, 2, 3], 7999).ganador, 1);
  assert.equal(recuento(votos, [1, 2, 3], 8000).ganador, -1);
  assert.equal(recuento(votos, [1, 3], 10).ganador, -1);
  votos.set(1, { icon: 11, at: 5 });
  assert.equal(recuento(votos, [1, 2, 3], 20).ganador, -1);
  assert.equal(recuento(votos, [1], 20).ganador, -1);
});
test("Doce reacciones con frases separadas por intensidad", () => {
  const datos = JSON.parse(
    readFileSync("data/content/reacciones.json", "utf8"),
  );
  assert.equal(datos.length, 12);
  for (const fila of datos) {
    assert.equal(fila.length, 3);
    assert.equal(new Set(fila.flatMap((x) => x.split("|"))).size, 6);
  }
});
