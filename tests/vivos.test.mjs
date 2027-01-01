import test from "node:test";
import assert from "node:assert/strict";
import {cast,invitados,decode,encode} from "../js/portrait.js";
import {figure,expresion,modes,ganadores,gestoMesa,gestoCartas,gestoPuntos} from "../js/figuras.js";

test("Cada gesto conserva el vestidor sin modificar el perfil",()=>{
  for(const modelo of [...cast,...invitados]){
    const perfil=encode(modelo);
    const original=decode(perfil);
    modes.forEach(([, ,eye,mouth],k)=>{
      assert.deepEqual(decode(expresion(perfil,k)),{...original,eye,mouth});
      assert.doesNotMatch(figure(perfil,k),/undefined|NaN|class="crown"/);
    });
    assert.deepEqual(decode(perfil),original);
    assert.match(figure(perfil,0,true),/class="crown"/);
  }
});

test("El podio respeta empates, equipos y supervivencia",()=>{
  assert.deepEqual(ganadores({valores:[2,2,0]}),[0,1]);
  assert.deepEqual(ganadores({valores:[2,2]}),[]);
  assert.deepEqual(ganadores({valores:[2,3],equipos:[[0,2],[1,3]]}),[1,3]);
  assert.deepEqual(ganadores({tipo:"vidas",valores:[0,1]},1),[1]);
  assert.deepEqual(ganadores(null),[]);
});

import {inclinacionLateral} from "../games/charadas.js";

test("Charadas sigue el lado de la pantalla en ambas orientaciones",()=>{
  const evento={beta:52,gamma:-48};
  assert.equal(inclinacionLateral(evento,0),-48);
  assert.equal(inclinacionLateral(evento,180),48);
  assert.equal(inclinacionLateral(evento,90),52);
  assert.equal(inclinacionLateral(evento,-90),-52);
  assert.equal(inclinacionLateral(evento,270),-52);
  assert.equal(inclinacionLateral({beta:null},90),null);
  assert.equal(inclinacionLateral({},0),null);
});

test("El gesto no delata roles ni respuestas privadas", () => {
  const gesto = (juego, fase, title) => gestoMesa(juego, {fase, title});
  assert.equal(gesto("el-impostor","rol","Eres impostor"), gesto("el-impostor","rol","Eres del grupo"));
  assert.equal(gesto("cuanto-me-conoces","secreto","Sí"), gesto("cuanto-me-conoces","secreto","No"));
  assert.equal(gesto("quien-soy","preguntar","¿Quién soy?"), gesto("quien-soy","preguntar","Gato"));
});

test("El retrato reacciona a aciertos, pases y rachas solo durante la fase indicada", () => {
  const gesto = (fase, efecto) => modes[gestoMesa("palabra-prohibida",{fase,efecto})]?.[0];
  assert.equal(gesto("describe",{accion:"acierto"}),"win");
  assert.equal(gesto("describe",{accion:"pasar"}),"sad");
  assert.equal(gesto("listo",{accion:"pasar"}),"wave");
  assert.equal(modes[gestoMesa("charadas",{fase:"actuar",efecto:{racha:2}})][0],"cool");
});

test("El gesto de Fiesta Cards usa solo datos públicos y distingue atacar de recibir",()=>{
  const a={match:"sala",seq:2,people:[{}, {}, {}],counts:[3,4,4],turn:0,direction:1,top:{id:1}};
  const b={...a,seq:3,turn:1,counts:[2,4,4],debt:5,top:{id:2,valor:"+5"}};
  assert.equal(gestoCartas(a,b,0),"laugh");
  assert.equal(gestoCartas(a,b,1),"enfado");
  assert.equal(gestoCartas(null,b,1),"enfado");
  assert.equal(gestoCartas(a,b,2),"");
  assert.equal(gestoCartas(b,{...b,seq:4,debt:0,turn:2,counts:[2,9,4]},1),"sad");
  assert.equal(gestoCartas(a,{...b,top:{id:3,valor:"bloqueo"},turn:2,debt:0},1),"shock");
  assert.equal(gestoCartas(null,{...a,counts:[3,4,1]},2),"cool");
});

test("El marcador celebra aciertos, respeta empates y distingue la última vida",()=>{
  const panel={nombres:["Ana","Leo"],valores:[1,1]};
  assert.equal(gestoPuntos(panel,0,true),"");
  assert.equal(gestoPuntos({...panel,aciertos:["Leo"]},1,false),"win");
  assert.equal(gestoPuntos({...panel,tipo:"vidas"},0,false),"fear");
  assert.equal(gestoPuntos({...panel,valores:[1,0]},0,true),"win");
  assert.equal(gestoPuntos({...panel,valores:[1,0]},1,true),"sad");
});
