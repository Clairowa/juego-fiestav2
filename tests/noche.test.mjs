import test from "node:test";
import assert from "node:assert/strict";
import { acumular, cifrasClasicas, premiosNoche } from "../js/noche.js?v=18.9.0";
import nunca from "../games/yo-nunca-nunca.js?v=18.9.0";
import ab from "../games/a-o-b.js?v=18.9.0";
import quien from "../games/quien-es-mas-probable.js?v=18.9.0";
import verdad from "../games/verdad-o-reto.js?v=18.9.0";
import impostor from "../games/el-impostor.js?v=18.9.0";
import { pantalla } from "../js/mesa.js?v=18.9.0";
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
