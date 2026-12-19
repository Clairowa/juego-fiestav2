import test from "node:test";
import assert from "node:assert/strict";
import { premios, sorpresa } from "../js/dinamica.js?v=18.3.0";
import ab from "../games/a-o-b.js?v=18.3.0";
import nunca from "../games/yo-nunca-nunca.js?v=18.3.0";
import quien from "../games/quien-es-mas-probable.js?v=18.3.0";
import reto from "../games/verdad-o-reto.js?v=18.3.0";
const jugadores = ["Ana", "Leo", "Sol"].map((name) => ({ id: name, name }));
const resumen = (j, respuestas) =>
  premios(j, { jugadores, historial: [{ respuestas }] });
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
import { detectar } from "../js/dinamica.js?v=18.3.0";
import { unanimidad } from "../js/consulta.js?v=18.3.0";
import { eventoMesa } from "../js/eventos-mesa.js?v=18.3.0";
const cuatro = [...jugadores,{id:"Eva",name:"Eva"}];
const si = {Ana:true, Leo:false, Sol:false, Eva:false};
const ronda = (respuestas, q = 0) => ({q,respuestas});
const foto = (respuestas, historial=[]) => ({
  fase:"resultados",jugadores:cuatro,modalidad:"online",historial,
  ...ronda(respuestas,historial.length),semilla:1,
});
const sortear = (f,valor=0) => sorpresa(f,false,nunca,eventos,()=>valor);
test("El traidor requiere cuatro votos completos, un único sí y sorteo inferior al 25 %", () => {
  const f = foto(si);
  assert.deepEqual(sortear(f,.249).implicados,["Ana"]);
  assert.equal(sortear(f,.25),undefined);
  assert.equal(sortear({...f,jugadores}),undefined);
  assert.equal(sortear(foto({...si,Eva:undefined})),undefined);
  assert.equal(sortear({...f,fase:"pregunta"}),undefined);
  assert.equal(sortear(foto({grupo:["Ana"]})).id,"traidor");
  assert.equal(sortear(foto({...si,Leo:true,Sol:true})).id,"santo");
  assert.equal(sortear(foto({grupo:[]})).id,"limpio");
  assert.equal(sortear(foto({grupo:cuatro.map(j=>j.id)})).id,"cementerio");
});
test("Al reconstruir una partida se conservan el sorteo, las tres rondas y los eventos usados", () => {
  const h = [ronda(si),ronda(si,1)];
  assert.equal(sortear(foto({grupo:[]},h)),undefined);
  h.push(ronda(si,2));
  const f = foto({grupo:[]},h);
  assert.equal(sortear(f).id,"limpio");
  assert.equal(sortear(foto(si,h)),undefined);
  assert.deepEqual(sorpresa(f,false,nunca,eventos),sorpresa(structuredClone(f),false,nunca,eventos));
});
test("La persona implicada también debe aceptar. El premio final no deshace un veto",()=>{
  const ids = cuatro.map(j=>j.id), todas = Object.fromEntries(ids.map(id=>[id,true]));
  assert.equal(unanimidad(ids,todas,false),true);
  assert.equal(unanimidad(ids,todas,true),false);
  assert.equal(unanimidad(ids,{...todas,Ana:undefined},false),false);
  const votos = {Ana:"A",Leo:"B",Sol:"B",Eva:"B"};
  assert.deepEqual(detectar(ab,cuatro,[ronda(votos)],true).implicados,["Ana"]);
  assert.deepEqual(premios(ab,{jugadores:cuatro,historial:[ronda(votos)]}),[]);
});
test("Pares, votos mutuos y rachas solo cuando hay evidencia suficiente",()=>{
  const a = ronda({Ana:"A",Leo:"B",Sol:"A",Eva:"B"});
  assert.equal(detectar(ab,cuatro,[a],true).id,"pais");
  assert.equal(detectar(ab,cuatro,Array(5).fill(a),true).id,"divorcio");
  const h = ronda({Ana:["Leo"],Leo:["Ana"]});
  assert.equal(detectar(quien,cuatro,[h],true).id,"duda");
  assert.equal(detectar(quien,cuatro,[h,h,h],true).id,"obsesion");
  assert.equal(detectar(quien,cuatro,[h],false),undefined);
  const t = ronda({Ana:"truth"});
  assert.equal(detectar(reto,cuatro,[t,t,t],true).id,"texto");
});
test("Catálogo por intensidad y eventos de mesa sin repetir",()=>{
  assert.equal(new Set(Object.values(eventos).map(e=>e.juego)).size,8);
  for(const e of Object.values(eventos)){
    assert.ok(e.cuando && e.titulo && e.frases.every(Boolean));
    assert.equal(new Set(e.frases).size,3);
    assert.ok([5,10,20,25,30].includes(e.probabilidad));
  }
  for (const [antes,estado,id] of [
    [{phase:"bomba",afectado:0},{phase:"fin",names:["A","B"],lives:[0,1],afectado:0},"destino"],
    [{phase:"describe",round:0},{phase:"listo",points:[0,0]},"cero"],
    [{phase:"voto"},{phase:"fin",spies:[1],pool:[0],votes:[1,0,0],names:["A","B","C"]},"judas"],
    [{phase:"confirma"},{phase:"revela",hits:[],protagonista:0,names:["A","B"]},"utileria"],
  ]) {
    estado.eventos={vistos:[],semilla:1,ronda:0,ultima:-3,tasas:{[id]:100},inicial:0};
    eventoMesa(antes,estado,10);
    assert.equal(estado.evento,id);
    estado.eventos.ronda+=4;
    eventoMesa(antes,estado,10);
    assert.equal(estado.evento,undefined);
  }
});
