import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {nueva, aplicar, retirar, jugable, mazo, finalCards} from "../games/fiesta-cards.js?v=20.5.0";
import {vistas, decode, manoActual, jugadaVisible} from "../js/cards-protocol.js?v=20.5.0";
const datos=JSON.parse(readFileSync(new URL("../data/content/fiesta-cards/mazo.json",import.meta.url)));
const gente=Array.from({length:9},(_,i)=>({uid:"u"+i,name:"J"+i,character:null}));
const partida=(n=3)=>nueva(gente.slice(0,n),0,"test",datos);
function enviar(m,valor,color=0) {
  if (valor) Object.assign(m.hands[m.state.turn][0],{valor,color});
  return aplicar(m,"u"+m.state.turn,{type:valor?"play":"draw",data:m.hands[m.state.turn][0]?.id,
    seq:m.state.seq,match:m.match},1);
}

test("Reparte cinco por persona y abre con un número en grupos de dos a ocho",()=>{
  assert.throws(()=>partida(1));
  assert.throws(()=>partida(9));
  assert.throws(()=>mazo({copias:{}}));
  for(let n=2;n<=8;n++){
    const m=partida(n);
    assert.ok(m.hands.every(h=>h.length===5));
    assert.match(m.state.top.valor,/^[1-8]$/);
    assert.equal(m.deck.length,92-5*n-1);
  }
});

test("El color o valor permite jugar. Se rechazan acciones ajenas, inválidas y atrasadas",()=>{
  const m=partida(),s=m.state;
  s.top={color:0,valor:"2"};
  assert.ok(jugable(s,{color:1,valor:"2"}));
  assert.ok(jugable(s,{color:0,valor:"4"}));
  assert.equal(enviar(m,"4",2),undefined);
  const a={type:"play",data:m.hands[0][0]?.id,seq:0,match:"test"};
  m.hands[0][0].color=0;
  for(const cambios of [{seq:1},{match:"vieja"},{data:500},{type:"timeout"}])
    assert.equal(aplicar(m,"u0",{...a,...cambios},1),undefined);
  assert.equal(aplicar(m,"u1",a,1),undefined);
  assert.equal(aplicar(m,"u0",a,m.deadline),undefined);
  assert.equal(enviar(m),undefined);
  assert.equal(aplicar(m,null,{type:"timeout"},m.deadline).state.turn,1);
  assert.equal(m.state.turn,0);
});

test("Los robos de diferente color se suman y pagar consume el turno",()=>{
  let m=partida();
  m.state.top.color=0;
  m=enviar(m,"+4");
  assert.equal(enviar(m,"giro"),undefined);
  m=enviar(m,"+5",1);
  assert.equal(m.state.debt,9);
  m=enviar(m,"+2",2);
  m=enviar(m);
  assert.deepEqual(m.state.counts,[15,4,4]);
  assert.equal(m.state.debt,0);
  assert.equal(m.state.turn,1);
});

test("Sin jugada se roba hasta poder jugar y se conserva el turno",()=>{
  const m=partida();
  m.state.top={valor:"3",color:0};
  m.hands[0].forEach(c=>Object.assign(c,{valor:"4",color:1}));
  m.deck=[{valor:"2",color:1}];
  m.discard=[{valor:"3",color:2}];
  const r=enviar(m);
  assert.equal(r.state.turn,0);
  assert.equal(r.hands[0].length,7);
  assert.deepEqual(r.state.top,m.state.top);
  m.discard=[];
  assert.equal(enviar(m).state.turn,1);
});

test("Bloqueo y giro respetan el sentido, incluso en pareja",()=>{
  for(const n of [2,4]){
    const m=partida(n);
    m.state.top.color=0;
    assert.equal(enviar(m,"bloqueo").state.turn,2%n);
    const giro=enviar(m,"giro");
    assert.equal(giro.state.direction,-1);
    assert.equal(giro.state.turn,n===2?0:3);
    assert.equal(enviar(giro,"bloqueo").state.turn,n===2?0:1);
  }
});

test("La última carta gana al instante, también si es un ataque",()=>{
  const m=partida();
  m.state.top.color=0;
  m.hands[0].length=1;
  const r=enviar(m,"+5");
  assert.equal(r.state.winner,0);
  assert.equal(r.state.phase,"over");
  assert.equal(r.state.debt,0);
  assert.equal(enviar(r),undefined);
});

test("La vista pública excluye manos y mazo. Solo cambia la mano activa y se rechazan revisiones cruzadas",()=>{
  const m=partida();
  m.state.top.color=0;
  const r=enviar(m,"giro"), a=vistas(m), b=vistas(r);
  assert.deepEqual(decode(b.private),r);
  const p=decode(b.public);
  for(const key of ["hands","deck","discard"]) assert.ok(!(key in p));
  assert.deepEqual(Object.keys(b.hands),["u0"]);
  assert.equal(manoActual(p,0,a.hands.u0),null);
  assert.equal(manoActual(p,0,{...b.hands.u0,match:"otra"}),null);
  assert.deepEqual(manoActual(p,1,a.hands.u1),r.hands[1]);
  assert.deepEqual(manoActual(p,0,b.hands.u0),r.hands[0]);
});
test("Al reciclar, los ataques gastados vuelven como números sin modificar la pila central",()=>{
  const m=partida();
  m.state.top={valor:"+4",color:1,id:82};
  m.state.debt=4;
  m.deck=[];
  m.discard=[{valor:"+5",color:2,id:90}];
  const r=enviar(m);
  assert.deepEqual(r.hands[0].at(-1),{valor:"5",color:2,id:90});
  assert.deepEqual(r.state.top,m.state.top);
  assert.equal(m.discard[0].valor,"+5");
  assert.equal(r.state.debt,0);
  assert.equal(r.state.turn,1);
});

test("Al salir se mantiene la mano de cada invitado y se respeta el sentido",()=>{
  const m=partida(4);
  m.state.direction=-1;
  const r=retirar(m,"u0",10);
  assert.equal(r.state.people[r.state.turn].uid,"u3");
  assert.deepEqual(r.hands[0],m.hands[1]);
  assert.deepEqual(vistas(r).hands,{});
  assert.equal(retirar(partida(2),"u1",10).state.phase,"cancel");
});

test("Dado solo para perdedores de una partida terminada en Picante o Con alcohol",()=>{
  const p={match:"reparto",people:gente.slice(0,3),phase:"over",winner:0};
  for(const nivel of [1,undefined,0,4]) assert.equal(finalCards(p,1,nivel),null);
  for(const nivel of [2,3]){
    for(const me of [-1,0,3]) assert.equal(finalCards(p,me,nivel),null);
    for(const phase of ["play","cancel"]) assert.equal(finalCards({...p,phase},1,nivel),null);
    for(const me of [1,2]) assert.ok(finalCards(p,me,nivel));
  }
});

test("La tirada se conserva al reconectar y la excusa es ocasional",()=>{
  const caras=new Set(), extras=new Set();
  for(let i=0;i<100;i++){
    const p={match:"partida"+i,people:gente.slice(0,2),phase:"over",winner:1};
    const evento=finalCards(p,0,2);
    assert.deepEqual(finalCards(structuredClone(p),0,2),evento);
    caras.add(evento.numero);
    extras.add(Boolean(evento.excusa));
  }
  assert.deepEqual(caras,new Set([1,2,3]));
  assert.equal(extras.size,2);
});

import { guiaMano } from "../js/cards-protocol.js?v=20.5.0";
test("La ayuda de la mano distingue combinar, acumular y robar sin enseñar la mano rival",()=>{
  const p={turn:0,people:[{name:"Leo"},{name:"Ana"}],top:{color:1,valor:"2"}};
  const cartas=[{id:3,color:1,valor:"4"},{id:4,color:0,valor:"+5"}];
  assert.deepEqual([...guiaMano(p,0,cartas).opciones],[3]);
  assert.equal(guiaMano(p,0,cartas).puedeRobar,false);
  assert.equal(guiaMano(p,0,cartas.slice(1)).puedeRobar,true);
  p.debt=7;
  assert.deepEqual([...guiaMano(p,0,cartas).opciones],[4]);
  assert.equal(guiaMano(p,0,cartas).puedeRobar,true);
  assert.match(guiaMano(p,0,cartas.slice(0,1)).accion,/robar 7/);
  assert.equal(guiaMano(p,1,cartas).opciones.size,0);
  assert.equal(guiaMano(p,1,cartas).puedeRobar,false);
});

test("Las señales del tapete identifican al afectado incluso al invertir y acumular",()=>{
  const publica=m=>decode(vistas(m).public);
  const inicio=partida();
  inicio.state.top.color=0;
  const giro=enviar(inicio,"giro"), salto=enviar(giro,"bloqueo");
  assert.equal(jugadaVisible(publica(inicio),publica(giro)).marca,"↺");
  assert.deepEqual(jugadaVisible(publica(giro),publica(salto)),
    {tipo:"bloqueo",indice:1,marca:"⊘",texto:"J2 bloqueó a J1"});
  const ataque=enviar(salto,"+4"), pila=enviar(ataque,"+5"), robo=enviar(pila);
  assert.deepEqual(jugadaVisible(publica(ataque),publica(pila)),
    {tipo:"ataque",indice:1,marca:"+9",texto:"J2 lanzó +5 · J1 recibe +9"});
  assert.equal(jugadaVisible(publica(pila),publica(robo)).texto,"J1 robó 9");
  // Una foto repetida, otra partida o un salto de revisiones no reproducen una jugada.
  for(const antes of [null,publica(robo),publica(ataque),{...publica(pila),match:"otra"}])
    assert.equal(jugadaVisible(antes,publica(robo)),undefined);
});
