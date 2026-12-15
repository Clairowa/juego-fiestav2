import test from "node:test";
import assert from "node:assert/strict";
import { alarma, cicloPartida } from "../js/ciclo.js?v=14.2.0";
import { paquete, lectorMesa } from "../js/mesa-sync.js?v=14.2.0";
import { mover } from "../js/mesa.js?v=14.2.0";
import bomba from "../games/bomba-de-palabras.js?v=14.2.0";

test("Repetir y salir retira cada escucha una sola vez", () => {
  const salidas = [];
  let total = 0;
  const partidas = cicloPartida({
    alSalir: (f) => salidas.push(f),
    vigente: () => true,
  });
  for (let i = 0; i < 4; i++) {
    const c = partidas.iniciar();
    total++;
    c.alSalir(() => total--);
    assert.equal(total, 1);
  }
  assert.equal(salidas.length, 1);
  salidas[0]();
  partidas.cerrar();
  assert.equal(total, 0);
});
test("El reloj descarta avisos viejos y comprueba el desfase antes de vencer", () => {
  let now = 0,
    n = 0;
  const cola = [];
  const r = alarma(
    () => now,
    (fn, ms) => cola.push({ fn, ms }),
    () => {},
  );
  r.hasta(5, () => n++);
  r.hasta(10, () => n++);
  now = 8;
  cola[0].fn();
  cola[1].fn();
  assert.equal(cola[2].ms, 2);
  now = 10;
  cola[2].fn();
  assert.equal(n, 1);
  r.hasta(12, () => n++);
  r.parar();
  now = 13;
  cola[3].fn();
  assert.equal(n, 1);
});
test("Un relevo puede recuperar una sala anterior y continuar sin reenviar el mazo", () => {
  const s = {
    names: ["Ana", "Eva", "Luis"],
    ids: ["a", "e", "l"],
    deck: [{ text: "Frutas" }],
    phase: "inicio",
    pos: 0,
    i: 0,
    rev: 0,
    online: true,
  };
  const leer = lectorMesa();
  assert.deepEqual(leer({ motor: JSON.stringify(s) }), s);
  const antes = paquete(bomba, s);
  const next = mover(bomba, s, 0, 0, 0);
  assert.equal(next.deck, s.deck);
  assert.equal(s.phase, "inicio");
  const delta = paquete(bomba, next, { ...antes, pedido: { rev: 0 } });
  assert.equal(delta.pedido, null);
  assert.ok(!("base" in delta));
  assert.deepEqual(lectorMesa()({ ...antes, ...delta }), next);
  const revision = paquete(bomba, { ...s, rev: 1 }, antes);
  assert.deepEqual(Object.keys(revision).sort(), ["motor", "rev", "vistas/a"]);
});
test("Solo el jugador activo recibe los términos privados", () => {
  const s = {
    names: ["Ana", "Eva"],
    ids: ["a", "e"],
    deck: [],
    phase: "turno",
    i: 0,
    rev: 0,
  };
  const { vistas } = paquete(
    {
      vista: () => ({
        privado: true,
        title: "secreto",
        prohibidas: ["secreto"],
      }),
    },
    s,
  );
  assert.match(vistas.a, /secreto/);
  assert.doesNotMatch(vistas.e, /secreto/);
});
