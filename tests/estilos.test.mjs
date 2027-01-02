import test from "node:test";
import assert from "node:assert/strict";
import { actitudes, baseEstilo, colecciones, estilos, fichaEstilo } from "../js/estilos.js?v=20.5.0";
import { cast, decode, encode, limits, alAzar } from "../js/portrait.js?v=20.5.0";
import { paraSala, desdeSala, svg } from "../js/characters.js?v=20.5.0";
import { figure, expresion, modes, gestoPropio } from "../js/figuras.js?v=20.5.0";
import { ultimoPuesto } from "../js/podio.js?v=20.5.0";
import { encuadre } from "../js/tarjeta-final.js?v=20.5.0";

test("Los 14 conjuntos conservan identidad, personalidad y entrada para persona y animal",()=>{
  const nombres=new Set();
  for (const [, ...opciones] of colecciones) {
    for(const {nombre,piezas} of opciones){
      nombres.add(nombre);
      for(const base of cast){
        const o={...base,mood:5,entry:3,detail:2,...piezas};
        const codigo=paraSala(encode(o));
        assert.equal(codigo.cuerpo,"retrato3");
        assert.equal(codigo.color.length,18);
        assert.deepEqual(decode(desdeSala(codigo)),o);
        assert.equal(o.style,base.style);
        assert.equal(o.detail,2);
        assert.equal(o.mood,5);
        assert.equal(o.entry,3);
        assert.equal(alAzar(o).mood,5);
        assert.doesNotMatch(figure(codigo),/undefined|NaN|<script/);
      }
    }
  }
  assert.equal(nombres.size,14);
});

test("Sin estilos adicionales se recuperan los dos formatos ya publicados",()=>{
  for(const detail of [0,1,12]){
    const normal=encode({...cast[0],detail});
    assert.equal(normal.cuerpo,detail?"retrato2":"retrato1");
    for(const k of Object.keys(estilos)){
      const extendido=encode({...decode(normal),[k]:limits[k]-1});
      assert.deepEqual(encode({...decode(extendido),...baseEstilo}),normal);
      assert.equal(decode({...extendido,cuerpo:"retrato1"}),null);
      assert.equal(decode({...extendido,color:extendido.color.slice(0,-1)+"z"}),null);
      assert.equal(decode({...extendido,color:extendido.color+"a"}),null);
    }
  }
  assert.equal(decode({cuerpo:"retrato3",color:"0".repeat(18)}),null);
  assert.equal(decode({cuerpo:"constructor",color:"0"}),null);
});

test("Las personalidades reaccionan sin quitar el disfraz, el efecto ni la mascota",()=>{
  for (const [mood,[actitud,titulo,,gesto]] of actitudes.entries()){
    const o={...cast[1],mood,buddy:3,aura:2,suit:1,entry:4,detail:16};
    const codigo=encode(o);
    assert.equal(fichaEstilo(o).actitud,actitud);
    assert.equal(fichaEstilo(o).titulo,titulo);
    assert.equal(fichaEstilo(o).insignias.length,4);
    assert.equal(gestoPropio(codigo),gesto);
    for (const k of modes.keys()){
      const copia=decode(expresion(codigo,k));
      assert.deepEqual({...copia,eye:o.eye,mouth:o.mouth},o);
      const imagen=figure(codigo,k);
      assert.match(imagen,/class="compa"/);
      assert.match(imagen,/class="destello/);
      assert.match(imagen,/data-entrada="4"/);
      assert.match(imagen,new RegExp('data-humor="'+mood+'"'));
      assert.equal(encode(o).color,codigo.color);
    }
    assert.doesNotMatch(svg(codigo,'"><img src=x>'),/<img/);
  }
});

test("El último no se deduce de un empate, un equipo ni una partida sin puntos",()=>{
  const posicion=valores=>ultimoPuesto({tipo:"puntos",valores});
  assert.equal(posicion([3,2,0]),2);
  assert.equal(posicion([0,2,2]),0);
  assert.equal(posicion([2,0,0]),-1);
  assert.equal(posicion([1,1]),-1);
  assert.equal(ultimoPuesto({tipo:"vidas",valores:[0,1]}),-1);
  assert.equal(ultimoPuesto({tipo:"puntos",valores:[2,1],equipos:[[0],[1]]}),-1);
  assert.equal(ultimoPuesto(null),-1);
});

test("La foto centra cada fila sin cortar ni superponer a los 2 a 15 participantes",()=>{
  for(let n=2;n<=15;n++){
    const {alto,fichas}=encuadre(n);
    assert.equal(fichas.length,n);
    for(const {x,y,paso} of fichas){
      assert.ok(x-paso/2>=0 && x+paso/2<=1080);
      assert.ok(y+paso*1.3<alto-64);
      const fila=fichas.filter(f=>f.y===y);
      assert.equal(fila[0].x+fila.at(-1).x,1080);
      for(const otro of fila)assert.ok(x===otro.x || Math.abs(otro.x-x)>.93*paso);
    }
  }
});
