import test from "node:test";
import assert from "node:assert/strict";
import { sonidoMesa } from "../js/mesa-efectos.js?v=19.9.0";
import { sonidoCartas } from "../js/cards-protocol.js?v=19.9.0";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("Las pistas sonoras no delatan roles ni cada trazo",()=>{
  for(const title of ["Eres impostor","Eres del grupo"])
    assert.equal(sonidoMesa(null,{fase:"rol",title}),"secreto");
  const v={fase:"dibujar",turn:0,rev:5};
  assert.equal(sonidoMesa(v,{...v,rev:6}),null);
  assert.equal(sonidoMesa(v,{fase:"cuadro"}),"resultado");
  const rol={fase:"rol",turn:1,rev:5};
  assert.equal(sonidoMesa(rol,rol),null);
});

test("La mesa distingue pase, explosión, acierto y anulación",()=>{
  const bomba={fase:"bomba",turn:0};
  assert.equal(sonidoMesa(bomba,{...bomba,turn:1}),"pase");
  assert.equal(sonidoMesa(bomba,{fase:"fin",fin:true}),"explosion");
  for(const accion of ["acierto","anular","pasar"]){
    const v={fase:"describe",turn:0,efecto:{carta:1}};
    assert.equal(sonidoMesa(v,{...v,efecto:{carta:2,accion}}),accion);
  }
});

test("Fiesta Cards identifica acciones públicas sin repetirlas",()=>{
  const a={match:"abc",phase:"play",top:{id:0},counts:[5,5],seq:0};
  const b={...a,seq:1,top:{id:1,valor:"giro"}};
  assert.equal(sonidoCartas(a,a,1),null);
  assert.equal(sonidoCartas(a,b,1),"giro");
  assert.equal(sonidoCartas(a,{...b,debt:4},1),"ataque");
  assert.equal(sonidoCartas(a,{...b,top:a.top,counts:[6,5]},1),"robo");
  const fin={...b,phase:"over",winner:0};
  assert.equal(sonidoCartas(a,fin,0),"final");
  assert.equal(sonidoCartas(a,fin,1),"fin");
});

test("Silenciar o esconder la página cancela incluso las notas futuras",()=>{
  const eventos={}, fuentes=new Set();
  const nodo=()=>({connect(destino){return destino},start(){fuentes.add(this)},stop(t){if(t===undefined) fuentes.delete(this)}});
  const parametro={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  let creados=0;
  const window={addEventListener(){},AudioContext:class {
    constructor(){creados++;this.currentTime=1;this.state="running"}
    createGain(){return {...nodo(),gain:parametro}}
    createOscillator(){return {...nodo(),frequency:parametro}}
  }};
  const document={addEventListener(k,fn){eventos[k]=fn}};
  runInNewContext(readFileSync(new URL("../js/pocket-sound.js",import.meta.url),"utf8"),{window,document});
  const s=window.fiestaSound;
  eventos.pointerdown();
  assert.equal(creados,0);
  s.toggle();
  s.play("revelar");
  assert.ok(fuentes.size>=8);
  s.toggle();
  assert.equal(fuentes.size,0);
  s.toggle();
  document.hidden=true;
  eventos.visibilitychange();
  s.play("final");
  assert.equal(fuentes.size,0);
  assert.equal(creados,1);
});

test("El volumen persiste, respeta el silencio y funciona sin almacenamiento",()=>{
  const datos = new Map([["fiesta-volumen","120"]]);
  function crear(localStorage) {
    const window={addEventListener(){}};
    runInNewContext(readFileSync(new URL("../js/pocket-sound.js",import.meta.url),"utf8"),
      {window,document:{addEventListener(){}},localStorage});
    return window.fiestaSound;
  }
  const store={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
  const audio=crear(store);
  assert.equal(audio.volumen(),100);
  audio.ajustar(40);
  assert.equal(audio.enabled(),false);
  assert.equal(crear(store).volumen(),40);
  const privado=crear();
  privado.ajustar(25);
  privado.ajustar(NaN);
  assert.equal(privado.volumen(),25);
});

test("La espera tiene un solo reloj, pausa al ocultar y respeta su ajuste independiente",()=>{
  const pendientes = new Map(), eventos = {}, activas = new Set(), guardar = new Map();
  let numero = 0;
  const parametro = {setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  const window = {addEventListener(){}, AudioContext:class {
    currentTime=1;
    state="running";
    createGain(){return {gain:parametro, connect(){}};}
    createOscillator(){return {frequency:parametro,connect(d){return d},start(){activas.add(this)},stop(t){if(!t) activas.delete(this)}};}
  }};
  const document = {addEventListener(k,fn){eventos[k]=fn;}};
  const localStorage={getItem:k=>guardar.get(k),setItem:(k,v)=>guardar.set(k,v)};
  runInNewContext(readFileSync(new URL("../js/pocket-sound.js",import.meta.url),"utf8"),{
    window, document, localStorage, setTimeout(fn,ms){pendientes.set(++numero,{fn,ms});return numero;},
    clearTimeout(id){pendientes.delete(id);}
  });
  const s=window.fiestaSound;
  s.esperar(true);
  assert.equal(pendientes.size,0);
  s.toggle();
  s.esperar(true);
  s.esperar(true);
  assert.equal(pendientes.size,1);
  const tarea=pendientes.get(1);
  assert.equal(tarea.ms,2600);
  pendientes.clear();
  const antes=activas.size;
  tarea.fn();
  assert.ok(activas.size>antes);
  assert.equal(pendientes.size,1);
  s.esperar(false);
  assert.equal(pendientes.size,0);
  assert.equal(activas.size,antes);
  s.esperar(true);
  document.hidden=true;
  eventos.visibilitychange();
  assert.equal(pendientes.size,0);
  assert.equal(activas.size,0);
  document.hidden=false;
  eventos.visibilitychange();
  assert.equal(pendientes.size,1);
  s.alternarAmbiente();
  assert.equal(guardar.get("fiesta-espera"),"0");
  assert.equal(s.enabled(),true);
  assert.equal(pendientes.size,0);
  s.alternarAmbiente();
  assert.ok(activas.size);
  s.parar();
  assert.equal(pendientes.size,0);
  assert.equal(activas.size,0);
});
