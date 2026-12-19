import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {seleccionar,validar} from "../js/catalog.js?v=18.8.0";
const datos=JSON.parse(readFileSync("data/games.json","utf8"));
const lista=(filtro,modalidad="local")=>seleccionar(datos.modos,modalidad,filtro,new Set(["fiesta-cards","a-o-b"])).map(m=>m.id);

test("El catálogo cruza favoritos y categorías con la modalidad",()=>{
  assert.deepEqual(validar(datos),[]);
  assert.deepEqual(lista("Favoritos"),["a-o-b"]);
  assert.deepEqual(lista("Favoritos","online"),["a-o-b","fiesta-cards"]);
  assert.deepEqual(lista("Palabras"),["bomba-de-palabras","palabra-prohibida"]);
  assert.deepEqual(lista("Cartas"),[]);
});
test("Express y selección aleatoria excluyen los juegos pendientes",()=>{
  assert.equal(lista("Express").length,6);
  const pendientes=datos.modos.map(m=>({...m,estado:"proximamente"}));
  for(const filtro of ["Todos","Express","Favoritos"])
    assert.deepEqual(seleccionar(pendientes,"online",filtro,new Set(lista("Todos"))),[]);
});

test("El impostor y Bomba de palabras solo aparecen en un celular",()=>{
  for(const id of ["el-impostor","bomba-de-palabras"]){
    assert.ok(lista("Todos","local").includes(id));
    for(const filtro of ["Todos","Favoritos","Express","Palabras","Deducción"]){
      assert.ok(!seleccionar(datos.modos,"online",filtro,new Set([id])).some(m=>m.id===id));
    }
  }
});

test("La selección y la guía respetan las modalidades de los doce juegos",()=>{
  const ambos=["quien-es-mas-probable","yo-nunca-nunca","verdad-o-reto","a-o-b"];
  assert.deepEqual(lista("Todos","local"),[...ambos,"el-impostor","bomba-de-palabras","palabra-prohibida","charadas","quien-soy"]);
  assert.deepEqual(lista("Todos","online"),[...ambos,"fiesta-cards","cuanto-me-conoces","dibuja-y-adivina"]);
  for(const m of datos.modos) for(const tipo of ["local","online"])
    assert.equal(Boolean(m.guia[tipo]),m.modalidades.includes(tipo),m.id);
});
