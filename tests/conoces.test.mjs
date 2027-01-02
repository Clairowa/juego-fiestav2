import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import juego, { reservaPrivada } from "../games/cuanto-me-conoces.js?v=20.5.0";
import { crear, mover, pantalla } from "../js/mesa.js?v=20.5.0";
import { paquete, lectorMesa } from "../js/mesa-sync.js?v=20.5.0";
import { filtrar, validar } from "../js/content-manager.js?v=20.5.0";

const leer = path => JSON.parse(readFileSync(new URL("../data/" + path, import.meta.url)));
const modo = leer("games.json").modos.find(m => m.id === "cuanto-me-conoces");
const banco = modo.contenido.flatMap(f => leer("content/" + modo.id + "/" + f).items);
const iniciar = (n = 3, online = false) => {
  const s = crear(modo, Array.from({ length: n }, (_, i) => "J" + i),
    filtrar(banco, { categoria: "amigos", intensidad: 1, jugadores: n }), online);
  if (online) s.ids = s.names.map((_, i) => "uid" + i);
  return s;
};
const paso = (s, a = 0, t = "") => mover(juego, s, s.i, s.rev, a, t);
const vista = (s, i) => pantalla(juego, s, i);

test("Conoces: 160 preguntas, 70 consignas y ambos niveles sin mezclar", () => {
  assert.deepEqual(validar({ version: 1, items: banco }, modo.id), []);
  assert.equal(new Set(banco.map(c => c.text)).size, 230);
  for (const nivel of [1, 2]) {
    const cartas = banco.filter(c => c.intensity === nivel);
    assert.equal(cartas.filter(c => c.type === "personal").length, 80);
    const consignas = cartas.filter(c => c.type === "consigna");
    assert.equal(consignas.length, 35);
    assert.ok(validar({ version: 1, items: [{ ...consignas[0], personas: true }] }, modo.id).length);
  }
  assert.deepEqual(vista(iniciar(2)).buttons, ["Preguntas"]);
  assert.equal(paso(iniciar(2), 1), undefined);
});

test("Una consigna de recambio por persona y ninguna aceptada se repite con quince cambios", () => {
  let s = paso(iniciar(15), 1);
  const vistas = new Set();
  for (let i = 0; i < 15; i++) {
    const primera = vista(s).title;
    vistas.add(primera);
    s = paso(s, 2);
    assert.notEqual(vista(s).title, primera);
    assert.equal(paso(s, 2), undefined);
    assert.equal(vista(s, (i + 1) % 15).note, undefined);
    vistas.add(vista(s).title);
    s = paso(s, 0, "privado-" + i);
  }
  assert.equal(vistas.size, 30);
  assert.deepEqual(new Set([s.autor, ...s.cola]), new Set(s.names.keys()));
});

test("Blancos, pases y retiro no publican texto ni conceden puntos", () => {
  for (const online of [false, true]) {
    let s = paso(iniciar(3, online), 1);
    s = online ? paso(s, 1) : paso(s, 0, "  ");
    s = paso(s, 1, "no compartir");
    s = online ? paso(paso(s, 0, "listo"), 1, "retirado") : paso(s, 1);
    assert.equal(s.phase, "fin");
    assert.deepEqual(s.points, [0, 0, 0]);
    assert.equal(s.sobres, undefined);
    assert.doesNotMatch(JSON.stringify(s), /no compartir|retirado/);
  }
});

test("El autor no vota por sí mismo, pasar no es fallar y se exige mayoría estricta", () => {
  for (const [votos, puntos] of [
    [[1, 1, 1], [1, 0, 0]], [[1, 1, 2], [0, 0, 0]], [[2, 0, 0], [0, 1, 1]],
  ]) {
    let s = paso(iniciar(), 1);
    s = paso(paso(paso(s, 0, "frase-secreta"), 1), 1);
    for (const a of votos) {
      assert.equal(vista(s).buttons.includes(s.names[s.i]), false);
      assert.equal(vista(s).panel, undefined);
      s = paso(s, a);
    }
    assert.equal(s.phase, "autoria");
    assert.deepEqual(s.points, puntos);
    assert.doesNotMatch(JSON.stringify(s), /frase-secreta/);
    assert.equal(paso(s).phase, "fin");
  }
});

test("Privacidad: ningún borrador viaja en el pedido, motor o vistas hasta pulsar Publicar", () => {
  const reserva = reservaPrivada();
  let s = paso(iniciar(3, true), 1);
  const secreto = "<b>solo-para-mi</b>";
  assert.equal(vista(s).campo, null);
  assert.ok(reserva.mostrar(vista(s)).campo);
  assert.equal(typeof paso(s, 0, secreto), "string");
  assert.deepEqual(reserva.preparar(vista(s), 0, "   "), { a: 1, t: "" });
  const accion = reserva.preparar(vista(s), 0, secreto);
  assert.deepEqual(accion, { a: 0, t: "listo" });
  s = paso(paso(paso(s, accion.a, accion.t), 1), 1);
  const previo = paquete(juego, s);
  assert.doesNotMatch(JSON.stringify(previo), /solo-para-mi/);
  s = lectorMesa()(previo);
  assert.equal(vista(s, 1).turn, null);
  assert.equal(reservaPrivada().mostrar(vista(s)).borrador, "");
  assert.equal(reserva.mostrar(vista(s)).borrador, secreto);
  assert.equal(reserva.preparar(vista(s), 1, secreto).t, "");
  const publicacion = reserva.preparar(vista(s), 0, secreto);
  s = paso(s, publicacion.a, publicacion.t);
  reserva.olvidar();
  assert.ok(vista(s, 1).note.includes(secreto));
  s = paso(paso(paso(s)));
  assert.doesNotMatch(JSON.stringify(paquete(juego, s)), /solo-para-mi/);
  assert.doesNotMatch(JSON.stringify(paquete(juego, paso(s))), /solo-para-mi/);
});

test("Preguntas en línea: la elección solo se envía después de cerrar las predicciones", () => {
  const reserva = reservaPrivada();
  let s = paso(iniciar(3, true));
  const accion = reserva.preparar(vista(s), 1, "");
  assert.equal(accion.a, 0);
  s = paso(s, accion.a);
  assert.equal(s.answer, undefined);
  s = paso(paso(s, 1), 1);
  assert.equal(s.phase, "confirma");
  assert.equal(s.answer, undefined);
  assert.deepEqual(s.points, [0, 0, 0]);
  assert.deepEqual(reservaPrivada().mostrar(vista(s)).buttons, ["Pasar"]);
  s = paso(s, reserva.preparar(vista(s), 0, "").a);
  assert.deepEqual(s.points, [0, 1, 1]);
  assert.equal(s.predicciones, undefined);
  assert.equal(paso(s).answer, undefined);
});

test("Conoces reserva una pregunta y hasta dos consignas por persona, sin cambiar el nivel", () => {
  for (const n of [2,3,15]) for (const online of [false,true]) {
    const {deck} = iniciar(n,online);
    assert.equal(deck.filter(c => c.type === "personal").length, n);
    assert.equal(deck.filter(c => c.type === "consigna").length, n < 3 ? 0 : 2*n);
    assert.ok(deck.every(c => c.intensity === 1));
    assert.equal(new Set(deck.map(c => c.id)).size, deck.length);
  }
});
