import test from "node:test";
import assert from "node:assert/strict";
import { cast, encode, decode, limits } from "../js/portrait.js?v=12.3.3";
import {
  normalizar,
  paraSala,
  desdeSala,
  svg,
} from "../js/characters.js?v=12.3.3";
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
