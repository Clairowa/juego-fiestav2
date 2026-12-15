import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  nueva,
  aplicar,
  participantes,
  mazo,
} from "../games/fiesta-cards.js?v=13.4.0";
import { vistas, decode } from "../js/cards-protocol.js?v=13.4.0";
const datos = JSON.parse(
  readFileSync(
    new URL("../data/content/fiesta-cards/mazo.json", import.meta.url),
  ),
);
const gente = ["Ana", "Leo", "Luz", "Sol"].map((uid) => ({ uid, name: uid }));
const partida = (mode = "normal") => nueva(mode, gente, 0, "test", datos);
const enviar = (m, i, type, data, now = m.state.start || 0) =>
  aplicar(m, gente[i].uid, { type, data, seq: m.state.seq }, now);
const abrir = (m, tipo) => {
  m.deck.push([tipo]);
  return enviar(m, 0, "draw");
};
const agotar = (m) => aplicar(m, null, { type: "timeout" }, m.deadline);
test("Se exige unanimidad en +18 y se pueden rechazar o dejar caducar las invitaciones", () => {
  let m = partida("adultos");
  assert.equal(agotar(m).state.phase, "cancel");
  assert.equal(enviar(m, 1, "decline").state.phase, "cancel");
  for (let i = 0; i < 4; i++) {
    assert.equal(enviar(m, 0, "draw"), null);
    m = enviar(m, i, "accept");
  }
  assert.equal(m.state.phase, "draw");
});
test("Dinamismo y las cartas adultas se filtran independientemente", () => {
  for (const mode of ["normal", "fiesta", "adultos"])
    for (const fisica of [true, false]) {
      const d = mazo(datos, mode, fisica);
      assert.equal(
        d.some((c) => c[0] === "fisica"),
        fisica,
      );
      assert.equal(
        d.some((c) => datos.adultos.includes(c)),
        mode === "adultos",
      );
    }
});
test("Votos privados, sin autovoto, sin duplicados y empate sin pérdidas", () => {
  let m = partida();
  assert.equal(enviar(m, 1, "draw"), null);
  m = abrir(m, "voto");
  assert.equal(enviar(m, 0, "answer", 0), null);
  m = enviar(m, 0, "answer", 1);
  assert.equal(enviar(m, 0, "answer", 2), null);
  const p = decode(vistas(m).public);
  for (const k of ["answers", "deck", "key"]) assert.ok(!(k in p));
  for (const i of [1, 2, 3]) m = enviar(m, i, "answer", i % 2 ? 0 : 1);
  assert.deepEqual(m.state.hp, [3, 3, 3, 3]);
});
test("Un escudo se consume una vez y no roba vidas", () => {
  const m = abrir(partida(), "ruleta");
  m.key = 0;
  m.state.shield[0] = true;
  const s = agotar(m).state;
  assert.equal(s.hp[0], 3);
  assert.equal(s.shield[0], false);
});
test("Un fantasma puede regresar una única vez y no interviene en la final", () => {
  let m = abrir(partida(), "memoria");
  m.state.hp[1] = 0;
  m = enviar(m, 1, "answer", m.key);
  m = agotar(m);
  assert.equal(m.state.hp[1], 1);
  m.state.hp[1] = 0;
  assert.ok(!participantes(m.state).includes(1));
  m.state.hp[2] = 0;
  m = agotar(m);
  assert.ok(m.state.duel);
  assert.deepEqual([...m.state.finalists].sort(), [0, 3]);
});

test("Los tres mazos de preguntas +18 quedan separados en todas las categorías", async () => {
  const {mazoPartida} = await import("../js/content-manager.js?v=13.4.0");
  const leer = ruta => JSON.parse(readFileSync(new URL("../data/"+ruta,import.meta.url)));
  for(const m of leer("games.json").modos.filter(m=>m.contenido?.includes("adultos.json"))){
    const items=m.contenido.flatMap(file=>leer("content/"+m.id+"/"+file).items);
    for(const categoria of ["amigos","pareja","fiesta"]) for(const intensidad of [1,2,3]){
      const lote=mazoPartida(items,{categoria,intensidad,jugadores:2});
      assert.ok(lote.length>=5);
      assert.ok(lote.every(i=>i.intensity===intensidad));
    }
  }
});
