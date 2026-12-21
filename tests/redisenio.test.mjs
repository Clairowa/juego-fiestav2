import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizarCodigo, codigoAzar } from "../js/codigo-sala.js?v=19.8.1";
import { filtrarGuia, avisoGrupo } from "../js/portada.js?v=19.8.1";
import { podio } from "../js/resumen.js?v=19.8.1";
import { crear, mover, pantalla } from "../js/mesa.js?v=19.8.1";
import bomba from "../games/bomba-de-palabras.js?v=19.8.1";
const {modos}=JSON.parse(readFileSync("data/games.json","utf8"));
test("Búsqueda de la guía tolera tildes y respeta filtros",()=>{
  assert.equal(filtrarGuia(modos,"Express","QUIEN SOY")[0].id,"quien-soy");
  assert.equal(filtrarGuia(modos,"Todos","").length,12);
  assert.deepEqual(filtrarGuia(modos,"Cartas","charadas"),[]);
});
test("Unirme acepta letras pegadas y comparte el alfabeto de Crear sala", () => {
  assert.equal(normalizarCodigo(" -a b- c D e"), "ABCD");
  assert.equal(normalizarCodigo("0iL1O ñ."), "");
  assert.equal(normalizarCodigo("FM"), "FM");
  const codigo = codigoAzar();
  assert.match(codigo, /^[A-HJKMNP-Z]{4}$/);
  assert.equal(normalizarCodigo(codigo), codigo);
});
test("Avisos de sala según los jugadores conectados",()=>{
  const buscar=id=>modos.find(m=>m.id===id);
  assert.equal(avisoGrupo(buscar("el-impostor"),2),"Falta 1");
  assert.equal(avisoGrupo(buscar("palabra-prohibida"),2),"Faltan 2");
  assert.equal(avisoGrupo(buscar("fiesta-cards"),9),"Máximo 8");
});
test("Podio respeta empates y nunca comparte una clave del impostor",()=>{
  assert.deepEqual(podio({nombres:["A","B","C"],valores:[1,3,3]}),["1. B · 3 puntos","1. C · 3 puntos","3. A · 1 punto"]);
  assert.deepEqual(podio({tipo:"revelacion",palabra:"secreta",indices:[1]}),[]);
});
test("Bomba conserva el tiempo oculto y registra solo pases válidos",()=>{
  let s=crear({min:2,max:15},["Ana","Paz"],[{id:"prueba",text:"Frutas"}],true);
  function paso(a,t="",now=0){s=mover(bomba,s,s.i,s.rev,a,t,now);}
  paso(0);paso(0);
  const v=pantalla(bomba,s);
  assert.equal(v.sigue,"Sigue Paz");
  assert.equal(v.clock,undefined);
  paso(0,"pera",1500);
  assert.equal(typeof mover(bomba,s,s.i,s.rev,0,"pera",1600),"string");
  while(s.phase!=="fin") {
    paso(-1,"",s.end);
    if(s.phase==="prepara") paso(0);
  }
  assert.deepEqual(pantalla(bomba,s).momentos,["3 rondas · 1 pase","Pase más rápido · Ana (1.5 s)","Primera explosión · Paz"]);
});
