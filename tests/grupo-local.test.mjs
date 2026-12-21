import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { grupoLocal } from "../js/players.js?v=19.8.1";
import { agregarJugador, cambiarPersonaje, mezclarLista, restaurarLista, validarEdicion } from "../js/local-game.js?v=19.8.1";
import { crearTransporteLocal } from "../js/transport-local.js?v=19.8.1";
import { crear, pantalla } from "../js/mesa.js?v=19.8.1";
import verdad from "../games/verdad-o-reto.js?v=19.8.1";
import impostor from "../games/el-impostor.js?v=19.8.1";

const { modos } = JSON.parse(readFileSync(new URL("../data/games.json", import.meta.url)));
const lista = restaurarLista(Array.from({length:15}, (_, i) => ({ nombre:"Amigo "+(i+1) })), () => 0);
const ids = grupo => grupo.map(j => j.id);

test("La partida respeta los límites de cada juego sin quitar a nadie de la lista guardada", () => {
  for (const modo of modos.filter(m => m.modalidades.includes("local"))) {
    const { min = 2, max = 15 } = modo;
    assert.equal(grupoLocal(lista, [], modo).sobran, 15 - max);
    const descansan = ids(lista.slice(min));
    const { grupo, faltan, sobran } = grupoLocal(lista, descansan, modo);
    assert.deepEqual(grupo, lista.slice(0, min));
    assert.equal(faltan + sobran, 0);
    assert.equal(grupoLocal(lista, [...descansan, lista[0].id], modo).faltan, 1);
  }
  assert.equal(grupoLocal(lista).grupo.length, 15);
  assert.equal(agregarJugador(lista, "Uno más").error, "lleno");
});

test("Mezclar conserva los asientos en pausa y cada nombre conserva su retrato", () => {
  const antes = [...lista];
  const descansan = [lista[0].id, lista[8].id, lista[14].id];
  const orden = mezclarLista(lista, () => 0, descansan);
  assert.notDeepEqual(orden, antes);
  for (const i of [0, 8, 14]) assert.equal(orden[i], antes[i]);
  assert.deepEqual(new Set(orden), new Set(antes));
  assert.deepEqual(lista, antes);
  assert.equal(grupoLocal(orden, [...descansan, "ausente", descansan[0]]).grupo.length, 12);
});

test("El editor valida antes de guardar y conserva las pausas al cambiar el nombre o el retrato", () => {
  const original = lista.slice(0, 3);
  const borrador = cambiarPersonaje(original, original[1].id, () => 0);
  assert.notDeepEqual(borrador[1].personaje, original[1].personaje);
  borrador[1].nombre = "  ";
  assert.equal(validarEdicion(borrador).id, original[1].id);
  borrador[1].nombre = "  AMIGO   1 ";
  assert.equal(validarEdicion(borrador).id, original[1].id);
  borrador[1].nombre = "  Luz   Sol  ";
  const editados = validarEdicion(borrador).lista;
  assert.equal(editados[1].nombre, "Luz Sol");
  assert.equal(original[1].nombre, "Amigo 2");
  assert.deepEqual(ids(editados), ids(original));
  assert.deepEqual(grupoLocal(editados, [original[1].id]).grupo, [original[0], original[2]]);
});

test("Verdad o reto reparte una ronda solo entre quienes juegan", () => {
  const { grupo } = grupoLocal(lista, ids(lista.slice(1, 14)));
  const t = crearTransporteLocal({ jugadores:grupo, juego:verdad,
    items:[{type:"truth"}, {type:"dare"}, {type:"truth"}, {type:"dare"}] });
  assert.equal(t.foto().turno, lista[0].id);
  t.responder("pass");
  assert.equal(t.foto().siguiente, lista[14].id);
  t.siguiente();
  assert.equal(t.foto().turno, lista[14].id);
  t.responder("pass");
  t.siguiente();
  assert.equal(t.foto().fase, "final");
});

test("Con cinco presentes El impostor oculta Doble impostor aunque haya quince registrados", () => {
  const modo = modos.find(m => m.id === "el-impostor");
  for (const n of [5, 6]) {
    const { grupo } = grupoLocal(lista, ids(lista.slice(n)), modo);
    const s = crear(modo, grupo.map(j => j.nombre), [{id:"prueba", text:"Prueba"}], false);
    assert.equal(pantalla(impostor, s).buttons.includes("Doble impostor"), n === 6);
  }
});
