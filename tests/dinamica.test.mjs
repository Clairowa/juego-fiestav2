import test from "node:test";
import assert from "node:assert/strict";
import { premios, sorpresa } from "../js/dinamica.js?v=19.7.0";
import ab from "../games/a-o-b.js?v=19.7.0";
import nunca from "../games/yo-nunca-nunca.js?v=19.7.0";
import quien from "../games/quien-es-mas-probable.js?v=19.7.0";
import reto from "../games/verdad-o-reto.js?v=19.7.0";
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
import { detectar } from "../js/dinamica.js?v=19.7.0";
import { unanimidad } from "../js/consulta.js?v=19.7.0";
import { eventoMesa } from "../js/eventos-mesa.js?v=19.7.0";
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
  assert.equal(new Set(Object.values(eventos).map(e=>e.juego)).size,12);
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

import { eventoCartas } from "../js/dinamica.js?v=19.7.0";
import { ataques } from "../games/fiesta-cards.js?v=19.7.0";

test("Las sorpresas de los clásicos no identifican votos privados",()=>{
  const cinco=[...cuatro,{id:"Luz",name:"Luz"}];
  for(const [j,grupo,respuestas,id] of [
    [quien,cuatro,{grupo:["Leo","Eva"]},"gemelos"],
    [nunca,cuatro,{Ana:true,Leo:false,Sol:true,Eva:false},"mitades"],
    [ab,cinco,{Ana:"A",Leo:"B",Sol:"B",Eva:"A",Luz:"A"},"recuento"]
  ]) assert.deepEqual(detectar(j,grupo,[ronda(respuestas)],!respuestas.grupo),{id,implicados:[]});
  assert.equal(detectar(reto,cuatro,[ronda({Ana:"dare"}),ronda({Leo:"truth"}),ronda({Ana:"truth"})],true).id,"volteo");
  assert.equal(detectar(nunca,cuatro,[ronda({Ana:true,Leo:false})],true),undefined);
});

test("Solo al cerrar el turno se reconoce la hazaña, nunca por el texto secreto",()=>{
  const actor={i:0,points:[0,0],phase:"actuar"};
  const pregunta={phase:"preguntar",points:[0,0],end:61000};
  for(const [antes,estado,id,ahora=1000] of [
    [{...actor,racha:3,points:[3,0]},{phase:"listo"},"oscar"],
    [actor,{phase:"fin"},"doblaje"],
    [{phase:"dibujar"},{phase:"cuadro",premio:3,trazos:["a"]},"museo"],
    [{phase:"dibujar"},{phase:"cuadro",premio:0,trazos:["a","b","c"]},"peritaje"],
    [pregunta,{i:0,phase:"identidad",points:[1,0]},"relampago",11000],
    [pregunta,{i:0,phase:"identidad",points:[0,0]},"fantasma",61000],
    [{phase:"voto"},{phase:"fin",tie:true,pool:[0,1],spies:[1],names:["A","B","C"]},"jurado"],
    [{phase:"describe",round:0},{phase:"listo",points:[4,1]},"locutor"],
    [{phase:"confirma"},{phase:"revela",hits:["B","C"],protagonista:0,names:["A","B","C"]},"manual"],
    [{phase:"bomba"},{phase:"prepara",names:["A","B"],lives:[1,2],afectado:0},"estatua"]
  ]){
    const motor={vistos:[],semilla:.2,ronda:0,ultima:-3,tasas:{[id]:100},inicial:0,anuladas:0,inicioPases:0};
    estado.eventos=motor;
    eventoMesa(antes,estado,ahora);
    assert.equal(estado.evento,id);
    assert.ok(eventos[id]);
    eventoMesa(antes,estado,ahora);
    assert.equal(estado.evento,undefined);
  }
  const e={vistos:[],semilla:1,ronda:0,ultima:-3,tasas:{fantasma:100,relampago:100}};
  for(const puntos of [0,1]){
    const s={phase:"identidad",points:[puntos,0],i:0,eventos:e};
    eventoMesa(pregunta,s,11001);
    assert.equal(s.evento,undefined);
  }
});

test("El cierre de cartas es reproducible y prioriza el ataque sin cambiar el resultado",()=>{
  const p={phase:"over",match:"prueba",counts:[0,1],top:{valor:"3"}};
  assert.equal(eventoCartas(p,ataques,eventos,()=>0),"fotofinal");
  assert.equal(eventoCartas({...p,phase:"play"},ataques,eventos,()=>0),undefined);
  assert.equal(eventoCartas(p,ataques,eventos,()=>.30),undefined);
  for(const valor of ataques){
    const cierre={...p,top:{valor}};
    assert.equal(eventoCartas(cierre,ataques,eventos,()=>0),"factura");
    assert.equal(eventoCartas(cierre,ataques,eventos),eventoCartas(structuredClone(cierre),ataques,eventos));
  }
});
