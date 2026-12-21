import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maxVueltas, rondaActual } from "../js/game-engine.js?v=19.7.1";
import { elegirParejas, mazoPartida, capacidad } from "../js/content-manager.js?v=19.7.1";
import { crearTransporteLocal } from "../js/transport-local.js?v=19.7.1";
import juego from "../games/verdad-o-reto.js?v=19.7.1";
import probable from "../games/quien-es-mas-probable.js?v=19.7.1";

const leer = (ruta) =>
  JSON.parse(readFileSync(new URL("../data/" + ruta, import.meta.url)));
const jugadores = Array.from({ length: 15 }, (_, i) => ({
  id: String(i),
  nombre: "Jugador " + i,
}));
const banco = ["verdades", "retos"].flatMap(
  (f) => leer("content/verdad-o-reto/" + f + ".json").items,
);
const cartas = mazoPartida(banco, { intensidad: 1, categoria: "amigos" });

test("Los cuatro juegos mantienen cartas distintas por nivel, grupo y modalidad", () => {
  const cantidades = {
    "quien-es-mas-probable": [60, 60, 40],
    "yo-nunca-nunca": [50, 60, 40],
    "verdad-o-reto": [60, 60, 60],
    "a-o-b": [60, 60, 40],
  };
  const { modos } = leer("games.json");
  for (const [id, porNivel] of Object.entries(cantidades)) {
    const modo = modos.find(m => m.id === id);
    const items = modo.contenido.flatMap(f => leer("content/" + id + "/" + f).items)
      .filter(i => i.active);
    const textos = items.map(i => [i.text, ...(i.opciones || [])].join("|").trim().toLowerCase());
    assert.equal(new Set(textos).size, items.length, id);
    assert.ok(items.every(i => i.tema), id);
    for (const modalidad of ["local", "online"]) {
      for (const categoria of ["amigos", "pareja", "fiesta"]) {
        for (const intensidad of [1, 2, 3]) {
          const filtro = { modalidad, categoria, intensidad };
          const todos = mazoPartida(items, { ...filtro, jugadores: 15 });
          assert.equal(todos.length, porNivel[intensidad - 1], id);
          assert.ok(todos.every(i => i.intensity === intensidad && i.category.includes(categoria)));
          const dos = mazoPartida(items, { ...filtro, jugadores: 2 });
          assert.ok(dos.length >= 30);
          assert.deepEqual(dos, todos.filter(i => (i.votos || 1) === 1));
        }
      }
    }
  }
});

test("Diez rondas entre diez personas dan diez elecciones a cada una", () => {
  const items = elegirParejas(cartas, 100);
  const t = crearTransporteLocal({
    items,
    jugadores: jugadores.slice(0, 10),
    juego,
  });
  for (let i = 0; i < 100; i++) {
    const f = t.foto();
    assert.equal(f.turno, String(i % 10));
    assert.equal(
      rondaActual(i, f.total, 10),
      "Ronda " + (1 + Math.floor(i / 10)) + " / 10",
    );
    assert.equal(f.salvavidas, 2);
    t.responder(i % 2 ? "dare" : "truth");
    t.revelar();
    assert.equal(t.foto().siguiente, i===99 ? null : String((i+1)%10));
    t.siguiente();
  }
  assert.equal(t.foto().fase, "final");
  assert.equal(t.foto().historial.length, 100);
  const ciclo = capacidad(cartas) * 2;
  for (let i = 0; i < items.length; i += ciclo) {
    const lote = items.slice(i, i + ciclo);
    assert.equal(new Set(lote.map((i) => i.id)).size, lote.length);
    if (i) assert.notEqual(items[i + 1].id, items[i - 1].id);
  }
});

test("El límite en línea conserva vueltas completas y respeta q de 0 a 99", () => {
  for (let n = 2; n <= 15; n++) assert.ok(maxVueltas(n) * n <= 100);
  assert.equal(maxVueltas(10), 10);
  assert.equal(maxVueltas(15), 6);
});

test("La defensa dura 20 segundos, no se reinicia y no cambia el voto", () => {
  const t = crearTransporteLocal({
    items: [{}, {}],
    jugadores,
    juego: probable,
  });
  t.defender(0);
  assert.equal(t.foto().defensa, null);
  t.responder(["1"]);
  const antes = Date.now();
  t.defender(0);
  const fin = t.foto().defensa;
  assert.ok(fin >= antes + 20000 && fin <= Date.now() + 20000);
  t.defender(0);
  assert.equal(t.foto().defensa, fin);
  t.siguiente();
  assert.equal(t.foto().defensa, null);
  assert.deepEqual(t.foto().historial[0].respuestas.grupo, ["1"]);
});

test("Hay suficientes misiones distintas en los cuatro juegos con misiones", () => {
  const datos = leer("content/misiones.json");
  for (const modo of leer("games.json").modos.filter(
    (m) => m.estado === "disponible" && !m.mesa,
  )) {
    if (modo.id === "fiesta-cards") { assert.equal(datos[modo.id], undefined); continue; }
    const textos = [...datos.grupo, ...datos[modo.id]];
    assert.ok(textos.length >= 15);
    assert.equal(new Set(textos).size, textos.length);
  }
});
