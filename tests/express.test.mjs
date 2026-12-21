import test from "node:test";
import assert from "node:assert/strict";
import { crear, mover, pantalla } from "../js/mesa.js?v=19.8.0";
import { paquete, lectorMesa } from "../js/mesa-sync.js?v=19.8.0";
import { desenlace } from "../js/mesa-efectos.js?v=19.8.0";
import mimos from "../games/charadas.js?v=19.8.0";
import dibujo from "../games/dibuja-y-adivina.js?v=19.8.0";
import quien from "../games/quien-soy.js?v=19.8.0";

function partida(j,n=2,online=true) {
  const nombres=Array.from({length:n},(_,i)=>"J"+i);
  const items=Array.from({length:48},(_,i)=>({id:"x"+i,text:"Secreto"+i}));
  let s=crear({min:2,max:15},nombres,items,online);
  if(online) s.ids=nombres;
  return (a,t="",now=0)=>{
    if (a!==undefined) s=mover(j,s,s.i,s.rev,a,t,now);
    return s;
  };
}

test("Charadas con equipo impar equilibra turnos y descarta aciertos tardíos",()=>{
  const jugar=partida(mimos,5);
  jugar(1); jugar(2);
  for(const i of [0,1,2,3,4,1]) {
    const s=jugar(0);
    assert.equal(s.i,i);
    assert.equal(s.end,90000);
    assert.equal(pantalla(mimos,s,(i+1)%5).title,"Turno privado");
    assert.equal(jugar(0).racha,1);
    assert.equal(jugar(1).racha,0);
    jugar(0,"",90000);
  }
  assert.equal(jugar().phase,"fin");
  assert.deepEqual(jugar().points,[3,3]);
});

test("Solo los demás reciben la identidad antes de revelar",()=>{
  const jugar=partida(quien);
  jugar(1);
  jugar(0,"Mototaxi");
  const s=jugar(0);
  const p=paquete(quien,s);
  assert.ok(!p.vistas.J0.includes("Mototaxi"));
  assert.ok(p.vistas.J1.includes("Mototaxi"));
  assert.equal(lectorMesa()(p).elegida,"Mototaxi");
  assert.deepEqual(jugar(0,"",60000).points,[0,0]);
  assert.equal(jugar(0).i,0);
  jugar(1); jugar(0); jugar(0);
  assert.equal(jugar(0).phase,"fin");
  assert.deepEqual(jugar().points,[0,1]);
});

test("El teléfono compartido muestra la identidad al grupo solo al empezar",()=>{
  const jugar=partida(quien,2,false);
  assert.ok(!quien.vista(jugar(0)).title.includes("Secreto"));
  assert.match(quien.vista(jugar(0)).title,/Secreto/);
});

test("Lienzo privado al elegir, trazos recuperables, deshacer y galería",()=>{
  const jugar=partida(dibujo);
  jugar(0);
  assert.deepEqual(pantalla(dibujo,jugar(0),1).buttons,[]);
  const s=jugar(2);
  assert.ok(!JSON.stringify(pantalla(dibujo,s,1)).includes("Secreto"));
  assert.equal(mover(dibujo,s,1,s.rev,3,"0AB"),undefined);
  assert.equal(typeof mover(dibujo,s,0,s.rev,3,"!",1),"string");
  const trazo="1"+"AB".repeat(39);
  const p=paquete(dibujo,jugar(3,trazo));
  assert.deepEqual(lectorMesa()(p).trazos,[trazo]);
  assert.deepEqual(JSON.parse(p.vistas.J1).trazos,[trazo]);
  assert.deepEqual(jugar(2).trazos,[]);
  jugar(3,"0CD"); jugar(0); jugar(0);
  jugar(0); jugar(1); jugar(1);
  const fin=jugar(0);
  assert.equal(fin.phase,"fin");
  assert.deepEqual(fin.points,[3,0]);
  assert.deepEqual(fin.galeria[0].trazos,["0CD"]);
  assert.equal(fin.galeria.length,2);
});

test("Pistas y puntos respetan los límites de 20, 40 y 60 segundos",()=>{
  for(const [ms,puntos] of [[19999,3],[20000,2],[40000,1],[60000,0]]) {
    const jugar=partida(dibujo,2,false);
    jugar(0); jugar(0);
    const s=jugar(0);
    assert.equal(pantalla(dibujo,s).title,"¡Adivinen!");
    assert.equal(dibujo.vista(s).pistas.length,2);
    assert.equal(jugar(0,"",ms).points[0],puntos);
  }
});

test("La tarjeta de la frente oculta la identidad a quien adivina", () => {
  const jugar = partida(quien, 3);
  jugar(1);
  jugar(0, "La reina del karaoke");
  const s = jugar(0);
  assert.equal(pantalla(quien, s, s.i).title, "¿Quién soy?");
  for (const i of [1, 2]) {
    const vista = pantalla(quien, s, i);
    assert.equal(vista.title, "La reina del karaoke");
    assert.deepEqual(vista.buttons, []);
  }
});

test("Las casillas del lienzo reciben solo la longitud y la inicial como pistas", () => {
  const jugar = partida(dibujo);
  jugar(0);
  jugar(0);
  const s = jugar(1);
  const palabra = pantalla(dibujo, s).title;
  const invitado = pantalla(dibujo, s, 1);
  assert.deepEqual(invitado.pistas, [palabra.length, palabra[0]]);
  assert.ok(!JSON.stringify(invitado).includes(palabra));
});

test("El relevo recupera todos los cuadros sin reenviarlos a cada trazo", () => {
  const jugar = partida(dibujo);
  jugar(0); jugar(0); jugar(1); jugar(3,"0AB"); jugar(0);
  const primero = jugar(0);
  const base = paquete(dibujo,primero);
  jugar(0); jugar(2);
  const s = jugar(3,"1CD");
  const delta = paquete(dibujo,s,base);
  assert.equal(delta.base,undefined);
  assert.doesNotMatch(JSON.stringify(delta),/0AB|galeria/);
  assert.deepEqual(lectorMesa()({...base,...delta}),s);
  assert.deepEqual(primero.galeria[0].trazos,["0AB"]);
  const antigua = {...base,base:JSON.stringify({deck:s.deck,ids:s.ids,names:s.names}),
    motor:JSON.stringify({galeria:s.galeria})};
  const migrada = paquete(dibujo,s,antigua);
  assert.deepEqual(lectorMesa()({...antigua,...migrada}),s);
  assert.doesNotMatch(migrada.motor,/0AB/);
  assert.doesNotMatch(delta["vistas/J0"],/Secreto/);
  jugar(1);
  const final = jugar(0);
  assert.equal(primero.galeria.length,1);
  assert.equal(lectorMesa()(paquete(dibujo,final,base)).galeria.length,2);
});

test("El historial de dibujo registra las tres palabras ofrecidas solo al elegir",()=>{
  const jugar=partida(dibujo);
  const antes=jugar(0), opciones=jugar(0);
  assert.deepEqual(dibujo.ofrecidas(antes,opciones).map(i=>i.text),dibujo.vista(opciones).buttons);
  assert.deepEqual(dibujo.ofrecidas(opciones,jugar(1)),[]);
});

test("Una identidad inventada por el grupo no consume una carta aleatoria",()=>{
  for (const manual of [false,true]) {
    const jugar=partida(quien,2,false);
    jugar(1);
    const antes=jugar(manual ? 0 : 1,manual ? "Mi personaje" : "");
    const ofertas=quien.ofrecidas(antes,jugar(0));
    assert.deepEqual(ofertas,manual ? [] : [antes.deck[0]]);
  }
});

test("El dibujo y la identidad solo anuncian los puntos tras la revelación", () => {
  for (const acierto of [true,false]) {
    for (const j of [quien, dibujo]) {
      const jugar = partida(j,2,j===dibujo);
      jugar(0);
      if (j===dibujo) jugar(0);
      const turno = jugar(0);
      for (const i of [0,1]) {
        const v = pantalla(j,turno,i);
        assert.equal(v.efecto,undefined);
        assert.equal(desenlace(v),"");
      }
      const cierre = jugar(acierto ? 0 : 1);
      for (const i of [0,1]) {
        const v = pantalla(j,cierre,i);
        assert.equal(v.efecto.puntos, cierre.points[0]);
        assert.equal(desenlace(v),acierto ? "acierto" : "sin-punto");
      }
    }
  }
});

test("El empate se decide por puntuación y no por número de ganadores", () => {
  const final=(tipo,valores)=>desenlace({fin:true,panel:{tipo,valores}});
  assert.equal(final("equipos",[3,3]),"empate");
  assert.equal(final("equipos",[4,3]),"final");
  assert.equal(final("puntos",[2,3,3]),"empate");
  assert.equal(final("puntos",[0,0]),"empate");
  assert.equal(final("vidas",[0,0,1]),"final");
  assert.equal(desenlace({fin:true,panel:{tipo:"revelacion",ganadores:[1,2]}}),"final");
  assert.equal(desenlace({fase:"secreto",panel:{aciertos:["Ana"]}}),"");
  assert.equal(desenlace({fase:"revela",panel:{aciertos:["Ana"]}}),"acierto");
  assert.equal(desenlace({fase:"autoria",panel:{aciertos:[]}}),"revelacion");
});
