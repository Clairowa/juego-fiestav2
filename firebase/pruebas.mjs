// Solo apunta al emulador local, con un espacio de prueba independiente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { limpiar, cliente, DIA, abandonada } from "./functions/limpieza.js";

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? "127.0.0.1:9023";
assert.match(host, /^127\.0\.0\.1:\d+$/);
const base = "http://" + host + "/";
const ns = "demo-fiesta-pruebas";
const admin = cliente(base, "owner");
const pedir = (ruta, opciones) => admin(ruta + (ruta.includes("?") ? "&" : "?") + "ns=" + ns, opciones);
const ahora = Date.now();
const hace = ahora - 2 * DIA;
const meta = { host: "ana", state: "lobby", created: hace };
const ana = { online: false, joinedAt: hace, offlineSince: hace + 100 };
const vieja = { meta, players: { ana } };
const escribir = (ruta, valor) => pedir(ruta + ".json", { method: "PUT", body: JSON.stringify(valor) });

test("Conserva salas activas, recientes, incompletas o con fechas dudosas", () => {
  assert.ok(abandonada(vieja, ahora));
  for (const cambio of [{ online: true }, { offlineSince: null }, { joinedAt: null },
    { offlineSince: ahora - DIA + 1 }, { offlineSince: hace - 1 }]) {
    assert.equal(abandonada({ meta, players: { ana, leo: { ...ana, ...cambio } } }, ahora), false);
  }
  assert.equal(abandonada({ ...vieja, meta: { ...meta, endsAt: ahora } }, ahora), false);
  assert.equal(abandonada({ meta: { ...meta, created: ahora } }, ahora), false);
});

test("La simulación no borra y una reconexión invalida el borrado condicionado", async () => {
  await escribir("rooms", { VIEJ: vieja, RACE: vieja, VIVA: { meta, players: { ana: { ...ana, online: true } } } });
  const simulacion = await limpiar(pedir, { ahora });
  assert.equal(simulacion.candidatas, 2);
  assert.equal(simulacion.borradas, 0);
  const resultado = await limpiar(async (ruta, opciones) => {
    if (ruta === "rooms/RACE.json" && opciones?.method === "PUT")
      await escribir("rooms/RACE/players/ana/online", true);
    return pedir(ruta, opciones);
  }, { ahora, aplicar: true });
  assert.equal(resultado.cambiaron, 1);
  assert.equal(resultado.borradas, 1);
  assert.deepEqual(Object.keys(await (await pedir("rooms.json")).json()).sort(), ["RACE", "VIVA"]);
});

function solicitar(uid, ruta, method = "GET", data) {
  const codificar = objeto => Buffer.from(JSON.stringify(objeto)).toString("base64url");
  const iat = Math.floor(Date.now()/1000);
  const token = codificar({alg:"none",typ:"JWT"}) + "." + codificar({
    sub:uid, user_id:uid, iat, exp:iat+3600, aud:ns, iss:"https://securetoken.google.com/"+ns,
    firebase:{sign_in_provider:"anonymous"}
  }) + ".";
  return fetch(base+"rooms/TEST/"+ruta+".json?ns="+ns+"&auth="+token,
    {method,body:JSON.stringify(data),redirect:"error"}).then(r=>r.status);
}

test("Presencia, límites de tiempo y permisos de lectura y voto", async () => {
  await pedir(".settings/rules.json", { method:"PUT", body:readFileSync(new URL("./database.rules.json",import.meta.url)) });
  await escribir("rooms/TEST", null);
  const fecha = { ".sv": "timestamp" };
  assert.equal(await solicitar("ana","meta","PUT",meta),401);
  assert.equal(await solicitar("ana","meta","PUT",{...meta, created:fecha}),200);
  const jugador = { name:"Ana", character:{cuerpo:"retrato1",color:"000000000000"}, joinedAt:fecha, online:true };
  assert.equal(await solicitar("ana","players/ana","PUT",jugador),200);
  assert.equal(await solicitar("leo","players/leo","PUT",{...jugador,name:"Leo"}),200);
  const gesto = {icon: 2, at: fecha};
  assert.equal(await solicitar("otro","gestosSala"),401);
  assert.equal(await solicitar("ana","gestosSala/leo","PUT",gesto),401);
  assert.equal(await solicitar("leo","gestosSala/leo","PUT",{...gesto,icon:9}),401);
  assert.equal(await solicitar("leo","gestosSala/leo","PUT",gesto),200);
  assert.equal(await solicitar("leo","gestosSala/leo","PUT",gesto),401);
  assert.equal(await solicitar("ana","gestosSala"),200);
  assert.equal(await solicitar("leo","players/leo/joinedAt","PUT",hace),401);
  assert.equal(await solicitar("leo","players/leo/offlineSince","PUT",hace),401);
  assert.equal(await solicitar("ana","meta","PATCH",{state:"question",q:0,game:"yo-nunca-nunca",endsAt:Date.now()+20000}),200);
  assert.equal(await solicitar("ana","gestosSala/ana","PUT",gesto),401);
  assert.equal(await solicitar("otro","players"),401);
  assert.equal(await solicitar("leo","players"),200);
  assert.equal(await solicitar("leo","votes/0/ana","PUT",true),401);
  assert.equal(await solicitar("leo","players/leo","PATCH",{online:false,offlineSince:fecha}),200);
  assert.equal(await solicitar("leo","votes/0/leo","PUT",true),401);
  assert.equal(await solicitar("leo","players/leo","PATCH",{online:true,offlineSince:null}),200);
  assert.equal(await solicitar("leo","votes/0/leo","PUT",true),200);
  assert.equal(await solicitar("leo","votes/0/leo","PUT",false),401);
  await escribir("rooms/TEST/meta/endsAt",hace);
  assert.equal(await solicitar("ana","votes/0/ana","PUT",false),401);
});

test("Juego sucio solo admite la carta asignada, una vez y para otra persona conectada", async () => {
  const codigo = "2-3-0-1-2";
  await escribir("rooms/TEST", {
    meta:{...meta,state:"results",q:1},
    players:{ana,leo:{online:true},luz:{online:false}},
    secretos:{leo:{agenda:{m2:codigo},limites:{m2:{desde:1,hasta:2}}}}
  });
  await escribir("rooms/TEST/players/ana/online",true);
  const usar = valor => solicitar("leo","hazanas/leo/m2","PUT",valor);
  const carta = {codigo,destino:"ana"};
  for (const destino of ["leo","luz","otro","../ana"])
    assert.equal(await usar({...carta,destino}),401);
  assert.equal(await usar({...carta,codigo:"2-3-2-1-2"}),401);
  assert.equal(await usar({...carta,extra:true}),401);
  assert.equal(await usar(carta),200);
  assert.equal(await usar(carta),401);
});

import { consumo } from "./consumo.mjs";
test("Las métricas diferencian sumas, picos y series sin muestras", async () => {
  const r = await consumo("prueba", async url => {
    const filtro = url.searchParams.get("filter");
    if (filtro.includes("storage/")) return Response.json({});
    const segunda = url.searchParams.has("pageToken");
    return Response.json({ timeSeries:[{ points:[{value:{int64Value:segunda?"4":"7"}}] }],
      nextPageToken: segunda ? undefined : "pagina" });
  });
  assert.equal(r.bytesSalida,11);
  assert.equal(r.picoConexiones,7);
  assert.equal(r.picoBytesAlmacenados,null);
});

test("Mesa: solo el anfitrión lee el motor y cada invitado recibe su propia vista", async () => {
  await pedir(".settings/rules.json", { method: "PUT", body: readFileSync(new URL("./database.rules.json", import.meta.url)) });
  await escribir("rooms/TEST", {
    meta: { ...meta, state: "question", game: "cuanto-me-conoces" },
    players: { ana: { online: true }, leo: { online: true }, sol: { online: true } },
    mesa: { turn: "leo", rev: 7, motor: "{}", vistas: { leo: "{}", sol: "{}" } }
  });
  assert.equal(await solicitar("ana", "mesa/motor"), 200);
  assert.equal(await solicitar("leo", "mesa/motor"), 401);
  assert.equal(await solicitar("leo", "mesa/vistas/leo"), 200);
  assert.equal(await solicitar("sol", "mesa/vistas/leo"), 401);
  const listo = { rev: 7, a: 0, t: "listo" };
  assert.equal(await solicitar("sol", "mesa/pedido", "PUT", listo), 401);
  assert.equal(await solicitar("leo", "mesa/pedido", "PUT", listo), 200);
  assert.equal(await solicitar("sol", "mesa/pedido"), 401);
  assert.equal(await solicitar("ana", "mesa", "DELETE"), 200);
});

test("Consulta de 5 s: veto anónimo, participación única y cierre solo sin vetos", async () => {
  await pedir(".settings/rules.json", {method:"PUT", body:readFileSync(new URL("./database.rules.json",import.meta.url))});
  const fin = Date.now();
  const path = "consultas/" + fin;
  await escribir("rooms/TEST", {meta:{...meta,game:"yo-nunca-nunca",endsAt:fin,state:"results"},
    players:{ana:{online:true},leo:{online:true}}});
  const fecha = {".sv":"timestamp"};
  assert.equal(await solicitar("leo",path+"/inicio","PUT",fecha),401);
  assert.equal(await solicitar("ana",path+"/inicio","PUT",fecha),200);
  assert.equal(await solicitar("ana",path+"/inicio","PUT",fecha),401);
  assert.equal(await solicitar("ana",path+"/marcas/leo","PUT",true),401);
  assert.equal(await solicitar("ana",path+"/marcas/ana","PUT",true),200);
  assert.equal(await solicitar("ana",path+"/marcas/ana","PUT",true),401);
  assert.equal(await solicitar("ana",path+"/cierre","PUT",true),401);
  assert.equal(await solicitar("leo",path,"PATCH",{"marcas/leo":true,veto:true}),200);
  assert.equal(await solicitar("ana",path+"/veto","GET"),401);
  assert.equal(await solicitar("ana",path+"/marcas","GET"),200);
  await escribir("rooms/TEST/"+path+"/inicio",fin-6000);
  assert.equal(await solicitar("ana",path+"/cierre","PUT",true),401);
  await escribir("rooms/TEST/"+path+"/veto",null);
  assert.equal(await solicitar("ana",path+"/cierre","PUT",true),200);
  await escribir("rooms/TEST/"+path+"/marcas/ana",null);
  assert.equal(await solicitar("ana",path+"/marcas/ana","PUT",true),401);
});

test("Dibujo acepta una respuesta por buzón, solo durante el turno y en privado", async () => {
  await pedir(".settings/rules.json", {method:"PUT", body:readFileSync(new URL("./database.rules.json",import.meta.url))});
  const inicio = Date.now()-10;
  const jugador = {online:true,joinedAt:inicio};
  await escribir("rooms/TEST", {
    meta:{...meta,game:"dibuja-y-adivina",state:"question"},
    players:{ana:jugador, leo:jugador, sol:jugador, noel:{...jugador,online:false}},
    mesa:{turn:"ana",dibujo:{inicio,fin:inicio+60000}}
  });
  const respuesta = {inicio, at:{".sv":"timestamp"}, texto:"un barco"};
  const ruta = "intentosDibujo";
  const enviar = (uid, texto=respuesta) => solicitar(uid,ruta+"/"+uid,"PUT",texto);
  assert.equal(await enviar("ana"),401);
  assert.equal(await enviar("otro"),401);
  assert.equal(await enviar("noel"),401);
  assert.equal(await solicitar("sol",ruta+"/leo","PUT",respuesta),401);
  for (const dato of [{inicio:0},{at:0},{texto:""},{texto:"x".repeat(41)},{puntos:5}]) {
    assert.equal(await enviar("leo",{...respuesta,...dato}),401);
  }
  assert.equal(await enviar("leo"),200);
  assert.equal(await enviar("sol"),200);
  assert.equal(await enviar("leo"),401);
  assert.equal(await solicitar("leo",ruta+"/sol"),401);
  assert.equal(await solicitar("ana",ruta),200);
  assert.equal(await solicitar("sol",ruta+"/leo","DELETE"),401);
  assert.equal(await solicitar("ana",ruta+"/leo","DELETE"),200);
  assert.equal(await solicitar("leo","mesa/dibujo/fin","PUT",inicio+999999),401);
  await escribir("rooms/TEST/mesa/dibujo/fin",inicio);
  assert.equal(await enviar("leo"),401);
  await escribir("rooms/TEST/mesa/dibujo/fin",inicio+60000);
  await escribir("rooms/TEST/meta/game","cuanto-me-conoces");
  assert.equal(await enviar("leo"),401);
  await escribir("rooms/TEST/meta/game","dibuja-y-adivina");
  await escribir("rooms/TEST/meta/state","lobby");
  assert.equal(await enviar("leo"),401);
  assert.equal(await solicitar("ana",ruta,"DELETE"),200);
});
