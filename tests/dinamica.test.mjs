import test from "node:test";
import assert from "node:assert/strict";
import { premios, sorpresa } from "../js/dinamica.js?v=14.2.0";
import ab from "../games/a-o-b.js?v=14.2.0";
import nunca from "../games/yo-nunca-nunca.js?v=14.2.0";
import quien from "../games/quien-es-mas-probable.js?v=14.2.0";
import reto from "../games/verdad-o-reto.js?v=14.2.0";
const jugadores = ["Ana", "Leo", "Sol"].map((name) => ({ id: name, name }));
const resumen = (j, respuestas) =>
  premios(j, { jugadores, historial: [{ respuestas }] });
test("Eventos estables solo al completar tres vueltas", () => {
  const f = {
    fase: "resultados",
    jugadores,
    sala: { meta: { order: ["a"] } },
    q: 2,
  };
  assert.ok(sorpresa(f, false));
  assert.equal(sorpresa(f, true), null);
  assert.deepEqual(sorpresa({ ...f, q: 8 }, true), sorpresa(f, false));
  assert.notDeepEqual(sorpresa({ ...f, q: 5 }, false), sorpresa(f, false));
  assert.equal(sorpresa({ ...f, fase: "pregunta" }, false), null);
});
test("Premios compartidos y confesiones sin nombres", () => {
  assert.equal(resumen(quien, { grupo: ["Ana", "Sol"] })[0][1], "Ana · Sol");
  assert.deepEqual(
    resumen(nunca, { Ana: true, Leo: false, Sol: false }),
    resumen(nunca, { grupo: ["Ana"] }),
  );
  assert.equal(resumen(nunca, { Ana: false })[0][1], "Todo el grupo");
  assert.deepEqual(resumen(nunca, {}), []);
});
test("Minorías locales y online, empates y abstenciones", () => {
  const votos = { Ana: "A", Leo: "B", Sol: "B" };
  assert.deepEqual(resumen(ab, votos), resumen(ab, { grupo: votos }));
  assert.equal(resumen(ab, votos)[0][1], "Ana");
  assert.equal(resumen(ab, { Ana: "A", Sol: "B" })[0][1], "Todo el grupo");
  assert.deepEqual(resumen(ab, {}), []);
});
test("Verdad o reto cuenta elecciones de ambos formatos y excluye pases", () => {
  const item = { type: "dare" };
  const r = premios(reto, {
    jugadores,
    historial: [
      { item, turno: "Ana", respuestas: { grupo: "dare" } },
      { item, respuestas: { Leo: "dare" } },
      { respuestas: { Sol: "pass" } },
    ],
  });
  assert.equal(r[0][1], "Ana · Leo");
});
