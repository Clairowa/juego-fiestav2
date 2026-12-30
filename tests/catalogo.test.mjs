import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {seleccionar,validar} from "../js/catalog.js?v=20.0.0";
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

test("La selección y la guía respetan las modalidades de los quince juegos",()=>{
  const ambos=["quien-es-mas-probable","yo-nunca-nunca","verdad-o-reto","a-o-b"];
  assert.deepEqual(lista("Todos","local"),[...ambos,"el-impostor","bomba-de-palabras","palabra-prohibida","charadas","quien-soy","el-sospechoso","paranoia","fiesta-casino"]);
  assert.deepEqual(lista("Todos","online"),[...ambos,"fiesta-cards","cuanto-me-conoces","dibuja-y-adivina","el-sospechoso","paranoia","fiesta-casino"]);
  for(const m of datos.modos) for(const tipo of ["local","online"])
    assert.equal(Boolean(m.guia[tipo]),m.modalidades.includes(tipo),m.id);
});

test("Todos une ambas modalidades sin duplicar juegos ni mostrar pendientes",()=>{
  const pendientes={...datos.modos[0], id:"pendiente", estado:"proximamente"};
  const union=new Set([...lista("Todos","local"),...lista("Todos","online")]);
  const visibles=seleccionar([...datos.modos,pendientes],"todos","Todos",new Set());
  assert.equal(visibles.length,union.size);
  assert.deepEqual(new Set(visibles.map(m=>m.id)),union);
  assert.deepEqual(lista("Favoritos","todos"),["a-o-b","fiesta-cards"]);
  assert.deepEqual(lista("Cartas","todos"),["fiesta-cards"]);
  assert.deepEqual(lista("Todos","invalida"),[]);
});

test("Los quince gatitos dependen del ID y dejan usar el icono en juegos nuevos",async()=>{
  const {gatito}=await import("../js/gatitos.js?v=20.0.0");
  const ilustraciones=[...datos.modos].reverse().map(m=>gatito(m.id));
  assert.equal(new Set(ilustraciones).size,15);
  for(const svg of ilustraciones){
    assert.match(svg,/^<svg.*viewBox="0 0 210 208"/);
    assert.match(svg,/aria-hidden="true"/);
    assert.doesNotMatch(svg,/undefined|NaN|<script|<image|href=/);
  }
  assert.match(gatito("el-impostor"),/sombrero/);
  assert.match(gatito("bomba-de-palabras"),/fuse/);
  assert.match(gatito("fiesta-cards"),/cards-in/);
  assert.equal(gatito("nuevo-juego"),null);
});
