import test from "node:test";
import assert from "node:assert/strict";
import { premios, sorpresa } from "../js/dinamica.js?v=15.2.3";
import ab from "../games/a-o-b.js?v=15.2.3";
import nunca from "../games/yo-nunca-nunca.js?v=15.2.3";
import quien from "../games/quien-es-mas-probable.js?v=15.2.3";
import reto from "../games/verdad-o-reto.js?v=15.2.3";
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

import { readFileSync } from "node:fs";
const eventos = JSON.parse(readFileSync(new URL("../data/content/eventos.json", import.meta.url)));
function evento(juego, respuestas, item = null) {
  const turnos = juego === reto;
  const f = { fase: "resultados", q: turnos ? 8 : 2, jugadores, respuestas, historial: [], item };
  return sorpresa(f, turnos, juego, eventos);
}

test("Las sorpresas corresponden al resultado sin señalar confesiones ni pases", () => {
  for (const [clave, juego, respuestas, item] of [
    ["empate-ab", ab, { Ana: "A", Leo: "B" }],
    ["mayoria-ab", ab, { Ana: "A", Sol: "A", Leo: "B" }],
    ["acuerdo-ab", ab, { grupo: { Ana: "A", Leo: "A" } }],
    ["empate-quien", quien, { grupo: ["Ana", "Leo"] }],
    ["ganador-quien", quien, { Sol: ["Ana"] }],
    ["coinciden-nunca", nunca, { grupo: [] }],
    ["mezcla-nunca", nunca, { Ana: false, Leo: true }],
    ["truth", reto, { Ana: "truth" }, { type: "truth" }],
    ["dare", reto, { grupo: "dare" }, { type: "dare" }],
    ["pausa", reto, { grupo: "pass" }],
    ["pausa", ab, {}],
  ]) assert.ok(eventos[clave].includes(evento(juego, respuestas, item)), clave);
  assert.deepEqual(evento(nunca, { grupo: ["Sol"] }), evento(nunca, { Ana: true, Sol: false }));
});

test("Treinta rondas con el mismo empate dan diez sorpresas distintas y reproducibles", () => {
  const historial = [], titulos = new Set();
  for (let q = 0; q < 30; q++) {
    const respuestas = { Ana: "A", Leo: "B" };
    const f = { q, historial, fase: "resultados", jugadores, respuestas, sala: { meta: { order: ["carta"] } } };
    const par = sorpresa(f, false, ab, eventos);
    if ((q + 1) % 3) assert.equal(par, null);
    else {
      assert.deepEqual(sorpresa(structuredClone(f), false, ab, eventos), par);
      titulos.add(par[0]);
    }
    historial.push({ q, respuestas });
  }
  assert.equal(titulos.size, 10);
});

test("El catálogo contiene títulos únicos e instrucciones completas", () => {
  const pares = Object.values(eventos).flat();
  assert.equal(new Set(pares.map(p => p[0])).size, pares.length);
  for (const par of pares) {
    assert.equal(par.length, 2);
    for (const texto of par) assert.ok(texto.trim());
  }
});

import { grupos } from "../js/guia-eventos.js?v=15.2.3";
test("La guía agrupa todas las sorpresas por juego y comparte las pausas", () => {
  const claves = Object.values(grupos).flatMap(g => Object.keys(g));
  assert.deepEqual([...claves, "pausa"].sort(), Object.keys(eventos).sort());
  for (const juego of [ab, nunca, quien, reto]) assert.ok(grupos[juego.id]);
});
