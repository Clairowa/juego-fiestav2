import test from "node:test";
import assert from "node:assert/strict";
import { cast, encode, decode, limits } from "../js/portrait.js?v=13.0.0";
import {
  normalizar,
  paraSala,
  desdeSala,
  svg,
} from "../js/characters.js?v=13.0.0";
test("Piezas de retrato conservadas en el perfil y la sala", () => {
  for (const base of cast)
    for (const [k, n] of Object.entries(limits))
      for (let i = 0; i < n; i++) {
        const draft = { ...base, [k]: i };
        const data = paraSala(normalizar(encode(draft)));
        assert.deepEqual(Object.keys(data), ["cuerpo", "color"]);
        assert.ok(
          Object.values(data).every(
            (v) => typeof v === "string" && v.length <= 24,
          ),
        );
        assert.deepEqual(decode(desdeSala(data)), draft);
        assert.doesNotMatch(svg(data, "<img>"), /undefined|<img>/);
      }
});
test("Rechaza índices fuera de rango y texto arbitrario", () => {
  for (const color of [
    "999999999999",
    "<svg>",
    "00000000000",
    "0000000000001",
    0,
  ])
    assert.equal(decode({ cuerpo: "retrato1", color }), null);
});

import { personajeAlAzar } from "../js/local-game.js?v=13.0.0";
test("Los perfiles antiguos y las salas usan el mismo retrato moderno", () => {
  const viejo = {cuerpo:"gato",color:"naranja",objeto:null};
  assert.equal(decode(normalizar(viejo)).pet,1);
  assert.deepEqual(paraSala(viejo),desdeSala({cuerpo:"gato",color:"naranja"}));
});
test("Quince jugadores reciben retratos distintos", () => {
  const lista = [];
  while (lista.length < 15) lista.push(personajeAlAzar(lista,()=>0));
  assert.ok(lista.every(decode));
  assert.equal(new Set(lista.map(x=>x.color)).size,15);
});
