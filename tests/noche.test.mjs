import test from "node:test";
import assert from "node:assert/strict";
import { acumular, cifrasClasicas, premiosNoche } from "../js/noche.js?v=19.7.1";
import { leerNoche, nocheLocal } from "../js/resumen.js?v=19.7.1";
import { estado } from "../js/state.js?v=19.7.1";
import nunca from "../games/yo-nunca-nunca.js?v=19.7.1";
import ab from "../games/a-o-b.js?v=19.7.1";
import quien from "../games/quien-es-mas-probable.js?v=19.7.1";
import verdad from "../games/verdad-o-reto.js?v=19.7.1";
import impostor from "../games/el-impostor.js?v=19.7.1";
import { pantalla } from "../js/mesa.js?v=19.7.1";
const grupo=[{nombre:"Sol",gano:true},{nombre:"Ana"},{nombre:"Leo"}];
const ronda={id:"a",juego:"fiesta-cards",grupo,sala:"ABC/1"};

test("Cambiar el orden o recibir el mismo final no duplica la partida",()=>{
  const n=acumular(null,ronda);
  assert.equal(acumular(n,{...ronda,grupo:grupo.toReversed()}),n);
  const dos=acumular(n,{...ronda,id:"b",grupo:grupo.toReversed()});
  assert.equal(dos.partidas,2);
  assert.equal(dos.juegos.length,1);
  assert.deepEqual(premiosNoche(dos).map(p=>p.nombres),[["Sol"],["Sol"]]);
  for (const cambio of [{sala:"ABC/2"},{sala:""},{grupo:grupo.slice(1)}])
    assert.equal(acumular(dos,{...ronda,...cambio}).partidas,1);
  const cierre={cerrada:n.ultima};
  assert.equal(acumular(cierre,ronda),cierre);
  assert.equal(acumular(cierre,{...ronda,id:"otra"}).partidas,1);
});

test("Se respetan los empates y se suman juegos sin inventar ganadores",()=>{
  const n=acumular(acumular(null,ronda),{...ronda,juego:"charadas",
    grupo:grupo.map(p=>({nombre:p.nombre,gano:p.nombre==="Ana"}))});
  assert.equal(n.juegos.length,2);
  assert.deepEqual(premiosNoche(n)[0].nombres,["Ana","Sol"]);
});

test("No guarda elecciones, identificadores privados, avatares ni textos",()=>{
  const jugadores=grupo.slice(0,2).map((p,i)=>({id:"privado"+i,name:p.nombre,personaje:"privado"}));
  let n;
  for (const [juego,respuestas] of [[ab,{privado0:"A",privado1:"B"}],[nunca,{grupo:[]}],
    [quien,{grupo:["privado1"]}],[verdad,{privado0:"dare"}]]){
    const historial=[{respuestas,item:{text:"privado",type:"dare"}}];
    n=acumular(n,{id:1,juego:juego.id,...cifrasClasicas(juego,{jugadores,historial})});
  }
  assert.doesNotMatch(JSON.stringify(n),/privado|respuestas|personaje/);
  assert.equal(n.unanimes,1);
  assert.equal(n.empates,1);
  assert.equal(n.cifras[0].votos,1);
  assert.equal(n.cifras[1].retos,1);
  assert.ok(n.cifras.every(c=>!c.victorias));
});

test("El impostor solo identifica el bando ganador al revelar el final",()=>{
  for(const texto of ["sol","luna"]){
    const s={phase:"adivina",i:1,spies:[1],names:["Ana","Leo","Lu"],deck:[{text:"sol"}]};
    assert.equal(pantalla(impostor,s).panel,undefined);
    impostor.actuar(s,0,texto);
    assert.deepEqual(pantalla(impostor,s).panel.ganadores,texto==="sol"?[1]:[0,2]);
  }
});

test("Descansar y volver mantiene las victorias y cuenta solo las partidas jugadas",()=>{
  const datos={lista:grupo,juego:"bomba-de-palabras",grupo};
  const una=acumular(null,{...datos,id:1});
  const pausa={...datos,id:2,grupo:[{nombre:"Leo",gano:true},{nombre:"Ana"}]};
  const dos=acumular(una,pausa);
  assert.equal(acumular(dos,pausa),dos);
  const tres=acumular(dos,{...datos,id:3,lista:grupo.toReversed(),grupo:grupo.toReversed()});
  assert.equal(tres.partidas,3);
  assert.deepEqual(tres.nombres,["Ana","Leo","Sol"]);
  assert.deepEqual(tres.cifras.map(c=>[c.partidas,c.victorias]),[[3,0],[3,1],[2,2]]);
  assert.deepEqual(premiosNoche(tres).map(p=>p.nombres),[["Sol"],["Sol"]]);
  assert.equal(una.cifras[2].partidas,1);
});

test("Un nombre que entra después no hereda puntos ni aparece antes de jugar",()=>{
  const lista=[...grupo,{nombre:"Zoe"}];
  const primera=acumular(null,{id:1,lista,juego:"quien-es-mas-probable",
    grupo:[{nombre:"Sol",votos:2},{nombre:"Leo",votos:1}]});
  assert.deepEqual(primera.nombres,["Leo","Sol"]);
  const otra=acumular(primera,{id:2,lista,juego:"verdad-o-reto",
    grupo:[{nombre:"Ana",retos:1},{nombre:"Leo"}]});
  assert.deepEqual(otra.nombres,["Ana","Leo","Sol"]);
  assert.deepEqual(otra.cifras.map(c=>[c.partidas,c.votos,c.retos]),[[1,0,1],[2,1,0],[1,2,0]]);
  assert.deepEqual(premiosNoche(otra).map(p=>p.nombres),[["Sol"],["Ana"]]);
  assert.equal(otra.juegos.length,2);
});

test("Cambiar la lista local o los integrantes de una sala empieza otra cuenta",()=>{
  const datos={id:"a",juego:"a-o-b",grupo:grupo.slice(1),lista:grupo};
  const una=acumular(null,datos);
  for(const lista of [datos.grupo,[...grupo,{nombre:"Luz"}],[{nombre:"Rosa"},...datos.grupo]]) {
    assert.equal(acumular(una,{...datos,id:"b",lista}).partidas,1);
  }
  const sala=acumular(null,{...ronda,lista:grupo});
  const otra=acumular(sala,{...ronda,id:"b",lista:grupo,grupo:datos.grupo});
  assert.equal(otra.partidas,1);
  assert.deepEqual(otra.nombres,["Ana","Leo"]);
});

test("Al continuar un resumen anterior, cada persona conserva sus partidas previas",()=>{
  const datos={grupo,juego:"a-o-b",id:"a"};
  const previo=acumular(acumular(null,datos),{...datos,id:"b"});
  previo.cifras.forEach(c=>delete c.partidas);
  const n=acumular(previo,{...datos,id:"c",lista:grupo,grupo:grupo.slice(1)});
  assert.deepEqual(n.cifras.map(c=>c.partidas),[3,3,2]);
});

test("El catálogo comprueba el grupo de la pestaña y descarta datos dañados",t=>{
  const anterior=estado.local;
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,"sessionStorage");
  t.after(()=>{
    estado.local=anterior;
    if (descriptor) Object.defineProperty(globalThis,"sessionStorage",descriptor);
    else delete globalThis.sessionStorage;
  });
  const n=acumular(null,{grupo:grupo.slice(1),lista:grupo,id:1,juego:"a-o-b"});
  let almacenado=JSON.stringify(n);
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{
    getItem:k=>k==="fp-noche-local" ? almacenado : null
  }});
  estado.local={jugadores:grupo.toReversed()};
  assert.deepEqual(nocheLocal(),n);
  assert.equal(leerNoche("ABC/1"),null);
  estado.local={jugadores:grupo.slice(1)};
  assert.equal(nocheLocal(),null);
  estado.local={jugadores:grupo};
  for (const dato of ["{",JSON.stringify({cerrada:n.ultima}),JSON.stringify({...n,cifras:[null,null]}),
    JSON.stringify({...n,empates:-1}),JSON.stringify({...n,cifras:[1,1]})]) {
    almacenado=dato;
    assert.equal(nocheLocal(),null);
  }
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,get(){throw Error("bloqueado");}});
  assert.equal(nocheLocal(),null);
});
