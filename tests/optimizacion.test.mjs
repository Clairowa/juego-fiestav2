import test from "node:test";
import assert from "node:assert/strict";
import { alarma, cicloPartida } from "../js/ciclo.js?v=19.9.0";
import { paquete, lectorMesa } from "../js/mesa-sync.js?v=19.9.0";
import { mover } from "../js/mesa.js?v=19.9.0";
import bomba from "../games/bomba-de-palabras.js?v=19.9.0";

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

import { crearReloj } from "../js/game-engine.js?v=19.9.0";

test("La cuenta regresiva despierta al cambiar de segundo y omite segundos perdidos", () => {
  let tiempo = 450, aviso, finales = 0;
  const pasos = [];
  const parar = crearReloj({
    finaliza: 3000,
    ahora: () => tiempo,
    programar: (fn, ms) => (aviso = { fn, ms }),
    cancelar: () => {},
    alTick: (ms) => pasos.push(ms),
    alTerminar: () => finales++,
  });
  assert.equal(aviso.ms, 550);
  tiempo = 1000;
  aviso.fn();
  assert.equal(aviso.ms, 1000);
  tiempo = 3600;
  aviso.fn();
  parar();
  assert.deepEqual(pasos, [2550, 2000, 0]);
  assert.equal(finales, 1);
});

test("Salir antes del cierre impide revelar la ronda desde un aviso pendiente", () => {
  let aviso, tiempo = 0;
  const parar = crearReloj({
    finaliza: 1000,
    ahora: () => tiempo,
    programar: (fn) => (aviso = fn),
    cancelar: () => {},
    alTerminar: () => assert.fail("Se reveló una ronda cerrada"),
  });
  parar();
  tiempo = 1000;
  aviso();
});

import { elegirOrden, registrarOrden } from "../js/content-manager.js?v=19.9.0";

test("La revancha separa temas recientes y sigue dando prioridad a las cartas nuevas", () => {
  const cartas = ["viajes","humor","humor","viajes","cocina","música"]
    .map((tema,i)=>({game:"prueba-revancha",id:String(i),tema}));
  registrarOrden(cartas.slice(0,2));
  const orden = elegirOrden(cartas,6,()=>.99);
  assert.deepEqual(orden.slice(0,2).map(i=>i.tema),["cocina","música"]);
  assert.ok(orden.slice(0,4).every(i=>Number(i.id)>=2));
  assert.equal(new Set(orden).size,6);
  assert.deepEqual(elegirOrden(cartas.slice(0,1),2),cartas.slice(0,1));
});

test("Las revanchas reparten el tema más frecuente antes de agotar los demás", () => {
  const cartas = Array.from({length:60}, (_,i) => ({
    game:"prueba-temas", id:String(i), tema:i < 17 ? "humor" : "tema-" + i
  }));
  const serie = [];
  for (let partida = 0; partida < 6; partida++) {
    const orden = elegirOrden(cartas, 10, () => .99);
    registrarOrden(orden);
    serie.push(...orden);
  }
  assert.equal(new Set(serie.map(i => i.id)).size, cartas.length);
  assert.ok(serie.every((item, i) => item.tema !== serie[i-1]?.tema));
});

import { admiteVoto, crearRevelador, mismaLista } from "../js/game-engine.js?v=19.9.0";
test("Un corte a mitad de ronda deja votar al regresar sin extender el plazo",async () => {
  const cierres=[];
  let tiempo=0;
  const r=crearRevelador(q=>cierres.push(q), {programar:()=>1,cancelar:()=>{}});
  const foto=(q,online,respuestas)=>({
    fase:"pregunta",q,finaliza:25,ahora:()=>tiempo,esAnfitrion:true,respuestas,
    jugadores:[{id:"a",online:true},{id:"b",online}]
  });
  r.revisar(foto(0,true,{}));
  r.revisar(foto(0,false,{a:"A"}));
  assert.deepEqual(r.progreso(), { total:2, recibidos:1, desconectados:1 });
  await Promise.resolve();
  assert.deepEqual(cierres,[]);
  r.revisar(foto(0,true,{a:"A",b:"B"}));
  await Promise.resolve();
  assert.deepEqual(cierres,[0]);
  r.revisar(foto(1,true,{}));
  tiempo=25;
  r.revisar(foto(1,false,{a:"A"}));
  await Promise.resolve();
  assert.deepEqual(cierres,[0,1]);
  tiempo=0;
  r.revisar(foto(2,false,{a:"A"}));
  assert.deepEqual(r.progreso(), { total:1, recibidos:1, desconectados:1 });
  await Promise.resolve();
  assert.deepEqual(cierres,[0,1,2]);
  r.detener();
});

test("La lista admite cambios de conexión y detecta altas, bajas, orden y retratos", () => {
  const grupo = ["Ana","Leo"].map((name,i) => ({
    name, id:String(i), online:true, personaje:{cuerpo:"retrato1",color:"azul"}
  }));
  const copia = structuredClone(grupo);
  copia[0].online = false;
  assert.ok(mismaLista(grupo,copia));
  assert.ok(!mismaLista(grupo,[...copia].reverse()));
  assert.ok(!mismaLista(grupo,copia.slice(1)));
  assert.ok(!mismaLista(copia.slice(1),grupo));
  for (const cambio of [{id:"3"},{name:"Lía"},{personaje:{cuerpo:"retrato1",color:"rojo"}}]) {
    assert.ok(!mismaLista(grupo,[{...copia[0],...cambio},copia[1]]));
  }
});

test("La votación se cierra al llegar a cero aunque aún no se vea el resultado", () => {
  let ahora = 19999;
  const f = {yo:"a", fase:"pregunta", ahora:()=>ahora, finaliza:20000, respuestas:{}};
  assert.ok(admiteVoto(f));
  assert.ok(!admiteVoto({...f, fase:"resultados"}));
  assert.ok(!admiteVoto({...f, error:"version"}));
  for (const voto of [false,true,"A",["a","b"]])
    assert.ok(!admiteVoto({...f, respuestas:{a:voto}}));
  ahora = 20000;
  assert.ok(!admiteVoto(f));
  ahora++;
  assert.ok(!admiteVoto(f));
});

test("El recuento solo muestra cantidades y conserva respuestas negativas mientras alguien regresa", () => {
  const r = crearRevelador(()=>{});
  const jugadores = ["a","b","c"].map(id=>({id,online:true}));
  const ronda = {jugadores, fase:"pregunta", finaliza:100, ahora:()=>0, q:2, esAnfitrion:false};
  r.revisar({...ronda, respuestas:{a:false, b:true}});
  const primero = {total:3,recibidos:2,desconectados:0};
  assert.deepEqual(r.progreso(),primero);
  r.revisar({...ronda, respuestas:{a:true,b:false,otro:true}});
  assert.deepEqual(r.progreso(),primero);
  r.revisar({...ronda, jugadores:jugadores.map(j=>({...j,online:j.id!=="a"})),respuestas:{a:false,b:true}});
  assert.deepEqual(r.progreso(),{...primero,desconectados:1});
  r.revisar({...ronda, jugadores:jugadores.slice(1),respuestas:{a:false,b:true}});
  assert.deepEqual(r.progreso(),{total:2,recibidos:1,desconectados:0});
  r.detener();
  assert.deepEqual(r.progreso(),{total:0,recibidos:0,desconectados:0});
});
