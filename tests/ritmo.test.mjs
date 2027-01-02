import { test } from "node:test";
import assert from "node:assert/strict";
import { elegirOrden, iniciarConMazo, recordarVistas, registrarOrden } from "../js/content-manager.js?v=20.5.0";
import { perfilCarta } from "../js/ritmo.js?v=20.5.0";
import { pausaParaLogro } from "../js/misiones.js?v=20.5.0";

const carta = (id, tema, text, game="ritmo") => ({id, game, type:"question", tema, text});
test("La situación se reconoce también en las opciones aunque cambien tema y palabras", () => {
  const a = carta("a", "humor", "¿Qué pareja sería la más tóxica?");
  const b = carta("b", "atracción", "¿Qué pareja se llevaría peor?");
  const c = carta("c", "grupo", "¿Quién se olvidaría de pagar la cuenta?");
  const d = {...carta("d", "amistad", "¿Qué elegirías?"), type:"choice", opciones:["Cobrar por Yape", "Pedir un favor"]};
  assert.ok(perfilCarta(a).contexto & perfilCarta(b).contexto);
  assert.ok(perfilCarta(c).contexto & perfilCarta(d).contexto);
  assert.equal(perfilCarta({...a,type:"tabu"}), null);
  const orden = elegirOrden([a,b,c,d], 4, () => .999);
  orden.slice(1).forEach((i,k) => assert.equal(perfilCarta(i).contexto & perfilCarta(orden[k]).contexto, 0));
});

test("El tono progresa sin modificar las cartas ni saltarse las que aún no se jugaron", () => {
  const banco = ["secretos","grupo","comida","musica","ex","casa","roche","confianza"]
    .map((tema,i) => Object.freeze(carta(String(i),tema,tema,"progresion")));
  const orden = elegirOrden(banco, 8, () => .99);
  assert.equal(perfilCarta(orden[0]).tension, 1);
  assert.equal(perfilCarta(orden.at(-1)).tension, 3);
  registrarOrden(banco.slice(1));
  assert.equal(elegirOrden(banco, 4)[0], banco[0]);
});

test("La revancha recuerda el contexto de la última carta aunque el tema sea otro", () => {
  const banco = ["En la combi", "El taxi", "Un regalo"].map((text,i) =>
    carta(String(i),String(i),text,"viajes"));
  registrarOrden(banco.slice(0,1));
  assert.equal(elegirOrden(banco, 2, () => .99)[0], banco[2]);
});

test("Reservar no gasta todo el mazo. Pasar o recibir un error no marca cartas vistas", async () => {
  const banco = ["a","b","c"].map(id => carta(id,id,id,"reservadas"));
  const recordar = recordarVistas();
  await iniciarConMazo(banco, 3, () => {});
  const f = {fase:"pregunta", esAnfitrion:true};
  recordar({...f, item:banco[0]});
  recordar({...f, item:banco[1], error:"version"});
  recordar({...f, item:null, pareja:banco.slice(1)});
  recordar({...f, esAnfitrion:false, item:banco[2]});
  recordar({...f, fase:"final", item:banco[1]});
  const orden = elegirOrden(banco, 3, () => .99);
  assert.deepEqual(orden, [banco[1],banco[2],banco[0]]);
});

test("Los logros esperan a una pausa libre de votaciones, defensa, dado y sorpresas", () => {
  const f = {fase:"resultados", modalidad:"online", ahora:()=>5};
  assert.equal(pausaParaLogro({...f,fase:"pregunta"},null,false),false);
  assert.equal(pausaParaLogro(f,{consulta:true}),false);
  assert.equal(pausaParaLogro({...f,defensa:10}),false);
  assert.equal(pausaParaLogro({...f,dado:1}),false);
  assert.equal(pausaParaLogro(f),true);
  assert.equal(pausaParaLogro({...f,fase:"final",dado:3}),true);
});

test("Las predicciones y las consignas separan fotos, mascotas y excusas con distintas palabras", () => {
  const pregunta = (text, opciones) => ({game:"cuanto-me-conoces",type:opciones?"personal":"consigna",text,opciones});
  const parejas = [
    [pregunta("De viaje",["Pido una foto","Leo"]), pregunta("Mi peor selfi")],
    [pregunta("Una mascota"), pregunta("Un perro")],
    [pregunta("Mi mejor coartada"), pregunta("La excusa de siempre")]
  ];
  for (const [a,b] of parejas) assert.ok(perfilCarta(a).contexto & perfilCarta(b).contexto);
  assert.equal(perfilCarta(parejas[0][1]).contexto & perfilCarta(parejas[2][0]).contexto, 0);
  assert.equal(perfilCarta({...parejas[0][1],game:"el-sospechoso"}), null);
});

test("También alternan las pistas sin tema, incluida la segunda palabra de El impostor", () => {
  for (const type of ["dibujo", "mimica", "identidad", "categoria", "clave", "consigna", "tabu"]) {
    const banco = ["Un contrato", "La oficina", "Un regalo"].map((text, i) =>
      ({ type, game:"pistas-"+type, id:String(i), text }));
    if (type === "clave") Object.assign(banco[0], { text:"Documento", par:"Contrato" });
    // No usar las cinco prohibidas como si fueran el tema de la carta.
    if (type === "tabu") banco[2].evitar = ["trabajo","empresa","jefe","entrevista","sueldo"];
    registrarOrden([banco[0]]);
    assert.deepEqual(elegirOrden(banco, 3, () => .99), [banco[2],banco[1],banco[0]], type);
  }
});

test("Al reciclar un mazo pequeño se elige entre las cartas más antiguas", () => {
  const banco = ["foto","selfi","video","comida"].map((text,i) => carta(String(i),"humor",text,"reciclado"));
  registrarOrden(banco);
  const orden = elegirOrden(banco, 4, () => .99);
  assert.ok(banco.slice(0,2).includes(orden[0]));
  assert.equal(new Set(orden).size, 4);
});
