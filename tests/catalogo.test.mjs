import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {seleccionar,validar} from "../js/catalog.js?v=18.0.0";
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
  assert.equal(lista("Express").length,7);
  const pendientes=datos.modos.map(m=>({...m,estado:"proximamente"}));
  for(const filtro of ["Todos","Express","Favoritos"])
    assert.deepEqual(seleccionar(pendientes,"online",filtro,new Set(lista("Todos"))),[]);
});
