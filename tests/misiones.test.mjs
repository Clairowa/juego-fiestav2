import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { destinatarios, publicarCarta } from "../js/misiones.js?v=19.8.1";
import { cargarCartas, leer, repartir, planDePartida, repartoLocal } from "../js/sorteo.js?v=19.8.1";
const datos = JSON.parse(readFileSync("data/content/ruleta.json", "utf8"));
test("Sin sorteo en la primera ronda y una sola carta en parejas", () => {
  assert.deepEqual(repartir(["a", "b"], 1), { a: {}, b: {} });
  const p = repartir(["a", "b"], 2, () => 0.99);
  assert.equal(p.b.m2, "2-2-2-3-2");
  assert.deepEqual(p.a, {});
});
test("Sorteo en ronda 2 o 3, sin solapamiento y sin repetir hasta agotar el grupo", () => {
  for (let n = 2; n <= 15; n++) {
    const ids = Array.from({ length: n }, (_, i) => "u" + i);
    const p = repartir(ids, 100, () => 0.85);
    const ciclos = new Set();
    let fin = 1;
    for (let r = 2; r <= 100; r++) {
      const elegidos = ids.filter((id) => p[id]["m" + r]);
      if (!elegidos.length) continue;
      if (fin === 1) assert.equal(r, 3);
      assert.ok(r > fin);
      assert.equal(elegidos.length, n >= 6 ? 2 : 1);
      for (const id of elegidos) {
        if (ciclos.size === n) ciclos.clear();
        assert.ok(!ciclos.has(id));
        ciclos.add(id);
        fin = leer(p[id]["m" + r], datos, 1).fin;
      }
    }
  }
});
test("Límites de rareza, plazos y contenido en los tres niveles", () => {
  for (const [valor, tipo] of [
    [0, 0],
    [0.599, 0],
    [0.6, 1],
    [0.899, 1],
    [0.9, 2],
    [0.999, 2],
  ]) {
    const codigo = Object.values(repartir(["a", "b"], 10, () => valor))
      .flatMap(Object.values)
      .find((c) => /^[23]-/.test(c));
    for (const nivel of [1, 2, 3]) {
      const m = leer(codigo, datos, nivel);
      assert.equal(m.tipo, tipo);
      assert.equal(m.fin - m.inicio + 1, tipo + 2);
      assert.ok(m.reto && m.poder);
    }
  }
  for (const nivel of datos.niveles)
    for (const fila of nivel) {
      assert.equal(new Set(fila.retos).size, 4);
      assert.equal(new Set(fila.poderes).size, 3);
    }
  assert.equal(leer("2-4-4-0-0", datos, 1), undefined);
});
test("Cada carta y cada beneficio tienen texto propio entre niveles", () => {
  const filas = datos.niveles.flat();
  assert.equal(new Set(filas.flatMap((f) => f.retos)).size, 36);
  assert.equal(new Set(filas.flatMap((f) => f.poderes)).size, 27);
});

test("Una sola decisión por partida, con agendas vacías para todo el grupo si no hay cartas", () => {
  const ids = ["a", "b", "c", "d", "e", "f"];
  for (const total of [2, 3, 50]) {
    let llamadas = 0;
    const plan = planDePartida(ids, total, () => { llamadas++; return 0.4; });
    assert.equal(llamadas, 1);
    assert.deepEqual(Object.keys(plan), ids);
    for (const id of ids) assert.deepEqual(plan[id], {});
    const activo = planDePartida(ids, total, () => 0.399);
    assert.equal(ids.filter(id => activo[id].m2).length, 2);
  }
  assert.deepEqual(planDePartida(["a", "b"], 1, () => 0), { a: {}, b: {} });
});

test("Juego sucio muestra título y consigna en las 36 cartas",()=>{
  for (const fila of datos.niveles.flat()) {
    for (const texto of fila.retos) assert.match(texto,/^[^·]+ · [^·]+$/);
  }
});

test("Solo se puede elegir a otra persona disponible en la partida",()=>{
  const grupo=[{id:"yo"},{id:"local"},{id:"sala",online:true},{id:"ausente",online:false}];
  assert.deepEqual(destinatarios(grupo,"yo"),grupo.slice(1,3));
});

test("El anuncio incluye el destino y solo usa el formato anterior si faltan permisos",async()=>{
  const carta={codigo:"2-3-0-0-1",key:"m2"};
  const envios=[];
  const canal={cumplir:async (k,v)=>envios.push([k,v])};
  const valor=await publicarCarta(canal,carta,"luz");
  assert.deepEqual(valor,{codigo:carta.codigo,destino:"luz"});
  assert.deepEqual(envios,[["m2",valor]]);
  canal.disponible=async id=>id==="luz";
  canal.cumplir=async (k,v)=>{
    if (typeof v==="object") throw Error("PERMISSION_DENIED");
    envios.push([k,v]);
  };
  assert.equal(await publicarCarta(canal,carta,"luz"),carta.codigo);
  assert.deepEqual(envios.at(-1),["m2",carta.codigo]);
  let intentos=0;
  canal.cumplir=async ()=>{ intentos++; throw Error("sin conexión"); };
  await assert.rejects(publicarCarta(canal,carta,"luz"),/sin conexión/);
  assert.equal(intentos,1);
});

test("Una denegación por desconexión conserva la carta sin anunciarla en voz alta", async () => {
  const carta = { codigo:"2-3-0-0-1", key:"m2" };
  const envios = [];
  const canal = {
    async cumplir(k, v) {
      envios.push([k, v]);
      throw Error("PERMISSION_DENIED");
    },
    async disponible(id) { assert.equal(id, "luz"); return false; }
  };
  await assert.rejects(publicarCarta(canal, carta, "luz"), /PERMISSION_DENIED/);
  assert.deepEqual(envios, [["m2", {codigo:carta.codigo, destino:"luz"}]]);
});

test("El formato anterior tampoco consume una carta si vence mientras se verifica la conexión", async () => {
  let vigente = true, lecturas = 0, escrituras = 0;
  const canal = {
    async cumplir() { escrituras++; throw Error("Permission denied"); },
    async disponible() { lecturas++; vigente = false; return true; }
  };
  const carta = { codigo:"2-3-0-0-1", key:"m2" };
  for (let i=0; i<2; i++)
    await assert.rejects(publicarCarta(canal, carta, "luz", () => vigente), /Permission denied/);
  assert.equal(lecturas, 1);
  assert.equal(escrituras, 2);
});

test("Volver a la partida local recupera los mensajes y las cartas jugadas sin sortear de nuevo", () => {
  const transporte = {}, ids = ["a", "b", "c", "d", "e", "f"];
  const original = repartoLocal(transporte, 1, ids, 5, () => 0);
  original.ronda = 2;
  original.cola.push("b", "c");
  original.jugadas.push(["a", "m2", {codigo:original.plan.a.m2, destino:"b"}]);
  original.leidas["logro:a:m2"] = "leida";
  const regreso = repartoLocal(transporte, 1, ids, 5, () => assert.fail("Sorteo duplicado"));
  assert.equal(regreso, original);
  assert.ok(regreso.plan.b.m2);
  assert.equal(regreso.jugadas.length, 1);
  assert.deepEqual(regreso.cola, ["b", "c"]);
  assert.equal(regreso.leidas["logro:a:m2"], "leida");
});

test("Otra partida y la revancha empiezan sin cartas ni anuncios de la anterior", () => {
  const transporte = {}, ids = ["a", "b"];
  const inicio = repartoLocal(transporte, 1, ids, 3, () => 0);
  inicio.cola.push("a");
  inicio.jugadas.push(["a", "m2", inicio.plan.a.m2]);
  inicio.leidas["logro:a:m2"] = "leida";
  for (const [sesion, semilla] of [[{}, 1], [transporte, 2]]) {
    const nueva = repartoLocal(sesion, semilla, ids, 3, () => 0.8);
    assert.deepEqual(nueva.plan, {a:{}, b:{}});
    assert.deepEqual(nueva.cola, []);
    assert.deepEqual(nueva.jugadas, []);
    assert.deepEqual(nueva.leidas, {});
  }
});

test("La guía, las cartas y los beneficios comparten la descarga y pueden reintentar tras un fallo", async t => {
  let peticiones = 0;
  t.mock.method(globalThis, "fetch", async () => {
    peticiones++;
    return {ok:peticiones > 1, json:async () => datos};
  });
  await assert.rejects(cargarCartas(), /cargar las cartas/);
  const carga = cargarCartas();
  assert.equal(cargarCartas(), carga);
  assert.equal(await carga, datos);
  assert.equal(await cargarCartas(), datos);
  assert.equal(peticiones, 2);
});
