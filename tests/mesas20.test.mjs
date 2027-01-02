import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {continuarPrivado,pasosMesa,paraPublico} from "../js/guia-mesa.js?v=20.5.0";
import {crear, mover, pantalla, cartasMostradas, suplir} from "../js/mesa.js?v=20.5.0";
import {paquete, lectorMesa} from "../js/mesa-sync.js?v=20.5.0";
import {elegirOrden, filtrar, registrarOrden, validar} from "../js/content-manager.js?v=20.5.0";
import sospechoso from "../games/el-sospechoso.js?v=20.5.0";
import paranoia from "../games/paranoia.js?v=20.5.0";
import casino,{valor, pago21, premio, color} from "../games/fiesta-casino.js?v=20.5.0";

const leer=r=>JSON.parse(readFileSync("data/"+r,"utf8"));
const modos=leer("games.json").modos;
const ids=new Map([[sospechoso,"el-sospechoso"],[paranoia,"paranoia"],[casino,"fiesta-casino"]]);
function partida(j,n=4,online=true) {
  const m=modos.find(m=>m.id===ids.get(j));
  const deck=m.sinMazo?[]:filtrar(leer("content/"+m.id+"/mazo.json").items,{categoria:"amigos",intensidad:1});
  const s=crear(m,Array.from({length:n},(_,i)=>"J"+i),deck,online);
  if(online) s.ids=s.names.map(n=>"uid"+n);
  return s;
}
function paso(j,s,a=0,t="",now=10) {
  const next=mover(j,s,s.i,s.rev,a,t,now);
  assert.equal(next?.rev,s.rev+1,s.phase+" "+a);
  return next;
}
function reconectar(j,s) {
  const datos=paquete(j,s);
  for (const [i,uid] of s.ids.entries()) {
    const v=JSON.parse(datos.vistas[uid]);
    assert.equal(v.actor,i===s.i);
    if (v.privado && !v.actor) {
      assert.deepEqual(v.buttons,[]);
      assert.ok(!v.campo && !v.escena);
      assert.notEqual(v.title,j.vista(s).title);
    }
  }
  return lectorMesa()(datos);
}
test("Los niveles de Paranoia se aíslan y el archivo para adultos es explícito",()=>{
  const mazo=leer("content/paranoia/mazo.json"),adultos=leer("content/paranoia/adultos.json");
  const s=partida(paranoia);
  assert.ok(!pantalla(paranoia,s).adultos);
  for (const i of [0,1,-1]) assert.equal(pantalla(paranoia,{...s,deck:adultos.items},i).adultos,true);
  assert.ok(validar(adultos,"paranoia","/mazo.json").length);
  assert.ok(validar(mazo,"paranoia","/adultos.json").length);
  for (const intensidad of [1,2,3]) for (const categoria of ["pareja","amigos","fiesta"]) {
    const items=filtrar([...mazo.items,...adultos.items],{intensidad,categoria});
    assert.equal(new Set(items.map(i=>i.text)).size,33);
    assert.ok(items.every(i=>i.intensity===intensidad));
  }
});
test("Casos de 4 a 15 personas, incluido autovoto, reloj, autores y pista inventada",()=>{
  for(const n of [4,8,15]) for(const modo of [0,1,2]) {
    let s=paso(sospechoso,partida(sospechoso,n),modo);
    const quien=s.sospechoso;
    assert.ok(!s.testigos.includes(quien));
    assert.ok(s.testigos.length>=2 && s.testigos.length<=4);
    while (s.phase==="declarar") {
      s=reconectar(sospechoso,s);
      const testigo=s.testigos.includes(s.i);
      if(!testigo) assert.equal(sospechoso.vista(s).title,"Eres detective");
      assert.equal(cartasMostradas(sospechoso,{},s).length,Number(testigo && modo===1));
      s=paso(sospechoso,s,0,"Declaración "+s.i);
    }
    while(s.phase==="evidencia") s=paso(sospechoso,s);
    const f=s.pistas.findIndex(x=>x.autor===s.falso);
    while(s.phase==="acusar") {
      const testigo=s.testigos.includes(s.i);
      s=paso(sospechoso,reconectar(sospechoso,s),testigo?0:quien);
      if(modo===2) s=paso(sospechoso,s,testigo?0:f);
    }
    assert.equal(s.phase,"captura");
    assert.equal(s.aciertos,n-s.testigos.length);
    assert.equal(s.puntos[quien],modo===2?2:1);
    s=paso(sospechoso,s);
    assert.equal(s.end,20010);
    s=paso(sospechoso,s,-1,"",s.end);
    const total=s.pistas.length;
    while(s.phase==="autor") {
      s=paso(sospechoso,s,s.pistas[s.indice].autor);
      s=paso(sospechoso,s);
    }
    assert.equal(s.puntos[quien],total+(modo===2?2:1));
    assert.ok(!JSON.stringify(s).includes("Declaración "));
    assert.notEqual(paso(sospechoso,s).sospechoso,quien);
    assert.equal(paso(sospechoso,s,1).phase,"fin");
  }
});
test("Si se omiten todas las declaraciones no se atasca ni se conceden puntos",()=>{
  let s=paso(sospechoso,partida(sospechoso,4,false),2);
  while(s.phase==="declarar") s=paso(sospechoso,s,1);
  assert.equal(s.phase,"sinPistas");
  assert.equal(paso(sospechoso,s).phase,"cierre");
  assert.equal(Math.max(...s.puntos),0);
});
test("Paranoia mantiene el secreto hasta aceptar y permite una sola repetición por persona",()=>{
  let s=paso(paranoia,partida(paranoia),1);
  while(s.phase==="buzon") s=paso(paranoia,s,0,"Mi secreto "+s.i);
  assert.ok(s.propia && s.propia!=="Mi secreto 0");
  assert.deepEqual(cartasMostradas(paranoia,{},s),[]);
  assert.equal(mover(paranoia,s,s.i,s.rev,s.i),undefined);
  s=paso(paranoia,reconectar(paranoia,s),3);
  s=paso(paranoia,s);
  assert.equal(mover(paranoia,s,s.i,s.rev,0,"",s.end-1),undefined);
  assert.equal(mover(paranoia,s,s.i,s.rev-1,0,"",s.end),undefined);
  s=paso(paranoia,s,-1,"",s.end);
  assert.ok(!JSON.stringify(paquete(paranoia,s).vistas).includes("Mi secreto"));
  assert.equal(paso(paranoia,{...s,cara:false}).propia,undefined);
  assert.equal(pantalla(paranoia,paso(paranoia,{...s,cara:true}),-1).title,s.propia);
  s=paso(paranoia,s,1);
  s=paso(paranoia,s,-1,"",s.end);
  assert.equal(s.phase,"destino");
  s=paso(paranoia,s);
  s=paso(paranoia,s,3);
  s=paso(paranoia,s);
  s=paso(paranoia,s,-1,"",s.end);
  assert.equal(s.phase,"destino");
  s=paso(paranoia,s);
  while(s.phase==="elegir") s=paso(paranoia,s,s.names.length);
  assert.equal(s.phase,"fin");
  assert.ok(!JSON.stringify(s).includes("Mi secreto"));
});
test("Casino respeta ases flexibles, empates, banca, sectores y premios netos",()=>{
  assert.equal(valor(["A♥","A♣","9♦"]),21);
  assert.equal(pago21(["K♠","7♥"],["9♣","8♥"]),0);
  assert.equal(pago21(["J♥","Q♥","7♦"],["K♣","K♦","5♣"]),-1);
  assert.equal(pago21(["J♥","9♦"],["K♣","K♦","5♣"]),1);
  assert.deepEqual([0,1,2].map(c=>Array.from({length:37},(_,n)=>color(n)).filter(k=>k===c).length),[18,18,1]);
  assert.deepEqual([premio([1,1,1]),premio([1,2,1]),premio([3,2,1])],[9,1,-1]);
});
test("Los dados solo permiten subir la cantidad o acusar. El perdedor transfiere 50",()=>{
  let s=paso(casino,paso(casino,partida(casino),1),2);
  s.dados=[4,4,5,1];
  s=paso(casino,reconectar(casino,s),3);
  s=paso(casino,s,1);
  const sube=paso(casino,s,1);
  assert.equal(mover(casino,sube,sube.i,sube.rev,1),undefined);
  s=paso(casino,s,6);
  assert.equal(mover(casino,s,s.i,s.rev,0,"",s.end-1),undefined);
  assert.deepEqual(paso(casino,s,-1,"",s.end).saldos,[1050,950,1000,1000]);
  const max=paso(casino,sube,3);
  assert.deepEqual(casino.vista(max).buttons,["¡Mentira!"]);
  const duda=paso(casino,max);
  assert.deepEqual(paso(casino,duda,-1,"",duda.end).saldos,[1000,950,1050,1000]);
});
test("Campeonato completo de 2 a 8, saldo no negativo, rotación y recuperación de partida",()=>{
  for (let n=2;n<=8;n++) for (const online of [true,false]) {
    let s=paso(casino,partida(casino,n,online));
    const vistas=new Set();
    for(let k=0;k<180 && s.phase!=="fin";k++) {
      if(online) s=reconectar(casino,s);
      const v=casino.vista(s);
      vistas.add(s.mesa);
      assert.equal(s.primero,(s.ronda-1)%n);
      assert.ok(s.saldos.every(x=>x>=0 && x%50===0));
      if(s.end) s=paso(casino,s,-1,"",s.end);
      else {
        let a=v.buttons.findIndex(Boolean);
        if(s.phase==="mentir" && s.anuncio) a=v.buttons.indexOf("¡Mentira!");
        s=paso(casino,s,a);
      }
    }
    assert.equal(vistas.size,5);
    assert.equal(s.phase,"fin");
    assert.deepEqual(casino.vista(s).panel.valores,s.saldos);
  }
});
test("Al desconectar se omite la apuesta y se puede transferir el control de la mesa",()=>{
  let s=paso(casino,partida(casino,2),1);
  s=suplir(casino,s,s.ids[1],1000);
  assert.equal(s.i,1);
  s=paso(casino,s,4);
  s=suplir(casino,s,s.ids[1],1000);
  assert.equal(s.i,1);
  s=paso(casino,s,2);
  s=paso(casino,s,-1,"",s.end);
  assert.deepEqual(s.saldos,[1000,1000]);
  assert.equal(paso(casino,s,1).phase,"fin");
  const p=paso(paranoia,partida(paranoia));
  assert.equal(suplir(paranoia,p,p.ids[1],1000).turno,1);
  assert.equal(suplir(paranoia,p,p.ids[0],1000),undefined);
});

test("Las ayudas del caso no delatan el rol y el segundo voto solo sigue abierto para la misma persona",()=>{
  let s=paso(sospechoso,partida(sospechoso),2);
  const ayuda=pasosMesa("el-sospechoso",pantalla(sospechoso,s));
  while (s.phase==="declarar") {
    assert.deepEqual(pasosMesa("el-sospechoso",pantalla(sospechoso,s)),ayuda);
    s=paso(sospechoso,s,0,"Deja las llaves en la mesa");
  }
  while (s.phase==="evidencia") s=paso(sospechoso,s);
  while (s.phase==="acusar") {
    const v=pantalla(sospechoso,s);
    s=paso(sospechoso,s);
    const w=pantalla(sospechoso,s);
    assert.equal(w.fase,"detectar");
    assert.ok(continuarPrivado(v,w));
    assert.ok(!continuarPrivado(v,{...w,rev:w.rev+2}));
    assert.ok(!continuarPrivado(v,{...w,actor:false}));
    assert.ok(!continuarPrivado(v,{...w,turn:99}));
    s=paso(sospechoso,s);
    assert.ok(!continuarPrivado(w,pantalla(sospechoso,s)));
  }
  assert.equal(pantalla(sospechoso,s).escena.falsa,s.pistas.findIndex(p=>p.autor===s.falso));
  assert.equal(pasosMesa("el-impostor",pantalla(sospechoso,s)),undefined);
});
test("Paranoia indica quién eligió y quién lanza sin mostrar la pregunta antes del resultado",()=>{
  const s=paso(paranoia,partida(paranoia));
  const pregunta=pantalla(paranoia,s).title;
  const lanzar=paso(paranoia,s,2);
  const girar=paso(paranoia,lanzar);
  const decidir=paso(paranoia,girar,-1,"",girar.end);
  for (const estado of [lanzar,girar,decidir]) {
    const vista=paraPublico(pantalla(paranoia,estado,1));
    assert.equal(vista.escena.nombre,"J0");
    assert.equal(vista.name,"J2");
    assert.ok(!JSON.stringify([vista,pasosMesa("paranoia",vista)]).includes(pregunta));
  }
  for (const cara of [true,false]) {
    const v=pantalla(paranoia,{...decidir,cara});
    assert.equal(v.buttons[0],cara?"Mostrar la pregunta":"Guardar el secreto");
    assert.equal(v.escena.lado,cara?"Cara":"Sello");
  }
});
test("Casino presenta el dato real del dado solo en la vista de su dueño",()=>{
  const s=paso(casino,paso(casino,partida(casino),1),2);
  const v=pantalla(casino,s);
  assert.equal(v.escena.dado,s.dados[s.i]);
  assert.equal(pantalla(casino,s,(s.i+1)%4).escena,undefined);
  const cantidad=paso(casino,s,4);
  const w=pantalla(casino,cantidad);
  assert.ok(continuarPrivado(v,w));
  assert.ok(continuarPrivado(w,pantalla(casino,paso(casino,cantidad,4))));
  assert.ok(!continuarPrivado(w,pantalla(casino,paso(casino,cantidad))));
  assert.ok(pasosMesa("fiesta-casino",w).ejemplo.includes("dados"));
});
test("La ruleta anticipa el retorno total y solo muestra el número al resolver",()=>{
  let s=paso(casino,partida(casino,2));
  for (const monto of [50,200]) {
    s=paso(casino,s,monto===50?0:2);
    const v=pantalla(casino,s);
    assert.deepEqual(v.escena.pagos,[monto*2,monto*2,monto*36]);
    assert.ok(!paraPublico({...v,actor:false}).title.includes("tus"));
    s=paso(casino,s,0);
  }
  assert.equal(pantalla(casino,s).escena.numero,undefined);
  s=paso(casino,s,-1,"",s.end);
  const v=pantalla(casino,s);
  assert.equal(v.title,v.escena.numero+" · "+["Rojo","Negro","Cero"][color(v.escena.numero)]);
  assert.equal(v.escena.balances[0].cambio,color(v.escena.numero)===0?50:-50);
});

test("Expediente y Paranoia ofrecen dos vueltas de quince sin repetir una pregunta", () => {
  for (const juego of ["paranoia","el-sospechoso"]) {
    const modo = modos.find(m => m.id === juego);
    const banco = modo.contenido.flatMap(f => leer("content/"+juego+"/"+f).items);
    for (const categoria of ["pareja","amigos","fiesta"]) {
      for (const intensidad of juego === "paranoia" ? [1,2,3] : [1,2]) {
        const items = filtrar(banco,{categoria,intensidad,jugadores:15})
          .map(c => ({...c,game:[juego,categoria,intensidad].join("-")}));
        assert.equal(new Set(items.map(c => c.text)).size, juego === "paranoia" ? 33 : 39);
        const primera = elegirOrden(items,15);
        registrarOrden(primera);
        const segunda = elegirOrden(items,15);
        assert.equal(new Set([...primera,...segunda].map(c => c.id)).size,30);
      }
    }
  }
  for (const n of [4,15]) assert.equal(partida(paranoia,n).deck.length,n);
});
