import test from "node:test";
import assert from "node:assert/strict";
import { crear, mover, pantalla } from "../js/mesa.js?v=19.9.0";
import { paquete, lectorMesa } from "../js/mesa-sync.js?v=19.9.0";
import juego from "../games/dibuja-y-adivina.js?v=19.9.0";
import { normalizarIntento } from "../games/adivinar.js?v=19.9.0";

const inicio = 1000;
function dibujo(n=4, opciones={}) {
  const nombres = Array.from({length:n}, (_,i) => "P" + i);
  let s = crear({id:"dibuja-y-adivina", min:2,max:15}, nombres, [{id:"uno",text:"Árbol"}], true, opciones);
  s.ids = nombres;
  for (const a of [0,0,0]) s = mover(juego,s,0,s.rev,a,"",inicio);
  return s;
}
const intento = (at,texto="arbol") => ({inicio,at,texto});

test("El chat tolera tildes, espacios, signos y artículos sin confundir ñ y n", () => {
  assert.equal(normalizarIntento("  ¡ EL   ÁRboL ! "), "arbol");
  assert.equal(normalizarIntento("La Inca   Kola"),"inca kola");
  assert.notEqual(normalizarIntento("año"),normalizarIntento("ano"));
  assert.equal(normalizarIntento("  ...  "),"");
});

test("Aciertos simultáneos por hora del servidor, un premio por persona y un solo bono al artista",()=>{
  const s = dibujo();
  const prev = structuredClone(s);
  const r = juego.intentos(s,{P2:intento(4000),P0:intento(1001),P1:intento(3000,"El árbol!")});
  assert.deepEqual(s,prev);
  assert.deepEqual(r.points,[3,5,4,0]);
  assert.equal(r.end,s.end-10000);
  assert.equal(r.rev,s.rev);
  assert.equal(pantalla(juego,r,0).buttons[0],null);
  assert.equal(mover(juego,r,0,r.rev,1,"",4001),undefined);
  const trazo = mover(juego,r,0,r.rev,3,"0BC",4020);
  assert.deepEqual(trazo.trazos,["0BC"]);
  const falso = juego.intentos(trazo,{P1:intento(4500),P2:intento(4500),P3:intento(4500,"casa"),x:intento(4600)});
  assert.deepEqual(falso.points,r.points);
  const datos = paquete(juego,falso);
  const publica = JSON.parse(datos.vistas.P3);
  assert.doesNotMatch(datos.vistas.P3,/arbol|árbol/i);
  assert.equal(publica.chat.mensajes.at(-1).texto,"casa");
  assert.equal(publica.chat.siguiente,3);
  assert.equal(datos.dibujo.fin,r.end);
  const fin = juego.intentos(lectorMesa()(datos),{P3:intento(5500)});
  assert.deepEqual(fin.points,[3,5,4,3]);
  assert.equal(fin.phase,"cuadro");
  assert.equal(fin.reparto.length,3);
  assert.equal(fin.chat,undefined);
  assert.equal(paquete(juego,fin,datos).dibujo,null);
  assert.doesNotMatch(JSON.stringify(fin),/casa/);
});

test("El reloj no se alarga y al vencer conserva los aciertos ya concedidos",()=>{
  for (const [transcurrido,premio] of [[19999,3],[20000,2],[40000,1],[59999,1]]) {
    const s=dibujo(3);
    const r=juego.intentos(s,{P1:intento(inicio+transcurrido)});
    assert.equal(r.end, Math.min(s.end,Math.max(s.end-5000,inicio+transcurrido+5000)));
    const final=mover(juego,r,0,r.rev,-1,"",r.end);
    assert.equal(final.phase,"cuadro");
    assert.deepEqual(final.points,[premio,5,0]);
  }
});
test("Se rechazan los intentos viejos, fuera de plazo o de personas ajenas",()=>{
  const s=dibujo();
  const r=juego.intentos(s,{P0:intento(2000),P1:intento(s.end),P2:{...intento(3000),inicio:0},
    P3:intento(2000,"A".repeat(41)),otro:intento(1200)});
  assert.deepEqual(r,s);
  const fallo=mover(juego,r,0,r.rev,1,"",inicio+123);
  assert.equal(fallo.phase,"cuadro");
  assert.deepEqual(fallo.points,[0,0,0,0]);
  assert.deepEqual(juego.intentos(fallo,{P1:intento(1234)}),fallo);
});
test("Con quince jugadores los catorce premios son distintos y todos positivos",()=>{
  const s=dibujo(15);
  const r=juego.intentos(s,Object.fromEntries(s.ids.slice(1).map((uid,i)=>[uid,intento(inicio+100+i)])));
  assert.equal(r.phase,"cuadro");
  assert.deepEqual(r.points.slice(1),Array.from({length:14},(_,i)=>14-i));
});
test("Solo se comparten los cinco últimos intentos y se recupera el turno sin duplicar puntos",()=>{
  let s=dibujo();
  for (let i=0;i<8;i++) s=juego.intentos(s,{P2:intento(inicio+i*1000,"prueba"+i)});
  assert.deepEqual(s.chat.mensajes.map(m=>m.texto),[3,4,5,6,7].map(i=>"prueba"+i));
  assert.deepEqual(lectorMesa()(paquete(juego,s)),s);
});
test("Las reglas anteriores conservan la mesa por voz y el cierre manual",()=>{
  const s=dibujo(2,{escrito:false});
  assert.equal(s.chat,undefined);
  assert.equal(pantalla(juego,s).buttons[0],"Acierto");
  assert.deepEqual(mover(juego,s,0,s.rev,0,"",30000).points,[2,0]);
});
