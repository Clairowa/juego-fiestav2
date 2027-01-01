import test from "node:test";
import assert from "node:assert/strict";
import { cast, invitados, encode, decode, limits, alAzar, estilosDisponibles, peinados, portrait, polo, primerosNuevos } from "../js/portrait.js?v=20.4.0";
import {
  normalizar,
  paraSala,
  desdeSala,
  svg,
} from "../js/characters.js?v=20.4.0";
test("Piezas de retrato conservadas en el perfil y la sala", () => {
  for (const base of cast)
    for (const [k, n] of Object.entries(limits))
      for (let i = 0; i < n; i++) {
        const draft = { ...base, [k]: i };
        const data = paraSala(normalizar(encode(draft)));
        assert.deepEqual(Object.keys(data), ["cuerpo", "color"]);
        assert.ok(
          Object.values(data).every(
            (v) => typeof v === "string" && v.length <= 24,
          ),
        );
        assert.deepEqual(decode(desdeSala(data)), draft);
        assert.doesNotMatch(svg(data, "<img>"), /undefined|<img>/);
      }
});
test("Rechaza índices fuera de rango y texto arbitrario", () => {
  for (const color of [
    "999999999999",
    "<svg>",
    "00000000000",
    "0000000000001",
    0,
  ])
    assert.equal(decode({ cuerpo: "retrato1", color }), null);
});

import { personajeAlAzar } from "../js/local-game.js?v=20.4.0";
test("Los perfiles antiguos y las salas usan el mismo retrato moderno", () => {
  const viejo = {cuerpo:"gato",color:"naranja",objeto:null};
  assert.equal(decode(normalizar(viejo)).pet,1);
  assert.deepEqual(paraSala(viejo),desdeSala({cuerpo:"gato",color:"naranja"}));
});
test("Quince jugadores reciben retratos distintos", () => {
  const lista = [];
  while (lista.length < 15) lista.push(personajeAlAzar(lista,()=>0));
  assert.ok(lista.every(decode));
  assert.equal(new Set(lista.map(x=>x.color)).size,15);
});

test("Reutilizar un retrato conserva etiquetas independientes y escapa cada nombre", () => {
  const personaje = encode(cast[0]);
  const inicial = svg(personaje, "Ana");
  const otro = svg({ ...personaje }, 'Eva" <img> & $&');
  assert.match(otro, /aria-label="Eva&quot; &lt;img&gt; &amp; \$&amp;"/);
  assert.doesNotMatch(otro, /Ana|<img>/);
  assert.equal(svg(personaje, "Ana"), inicial);
  const distinto = encode({ ...cast[0], shirt: (cast[0].shirt + 1) % limits.shirt });
  Object.assign(personaje, distinto);
  assert.notEqual(svg(personaje, "Ana"), inicial);
});

test("Los retratos mantienen el dibujo tras recorrer muchas combinaciones", () => {
  const base = encode(cast[0]);
  const antes = svg(base);
  for (let shirt = 0; shirt < limits.shirt; shirt++)
    for (let bg = 0; bg < limits.bg; bg++)
      svg(encode({ ...cast[0], shirt, bg }));
  assert.equal(svg(base), antes);
});

test("Cada lista de peinados es independiente y Azar conserva la selección",()=>{
  const todos=Object.values(peinados).flat();
  assert.deepEqual(todos.sort((a,b)=>a-b),Array.from({length:limits.style},(_,i)=>i));
  for(const lista of Object.values(peinados)) for(const style of lista){
    const base={...cast[1],style};
    assert.deepEqual(estilosDisponibles(base),lista);
    for(let i=0;i<lista.length;i++){
      const aleatorio=alAzar(base,()=>(i+.5)/lista.length);
      assert.equal(aleatorio.style,lista[i]);
      assert.equal(aleatorio.pet,0);
    }
  }
  assert.deepEqual(estilosDisponibles(cast[0]),todos);
});

test("Los cosméticos conservan los códigos anteriores y caben en el perfil y la sala",()=>{
  const anterior={cuerpo:"retrato1",color:"011111101351"};
  assert.deepEqual(encode(decode(anterior)),anterior);
  for(const pet of [0,1]){
    const nuevo={...cast[1],pet,style:13,hat:12,lens:8,print:13};
    const sala=paraSala(encode(nuevo));
    assert.equal(sala.color.length,12);
    assert.deepEqual(decode(desdeSala(sala)),nuevo);
    assert.equal(decode({...sala,color:"0"+limits.style.toString(36)+sala.color.slice(2)}),null);
  }
});

test("Los detalles de cara se combinan con cualquier perfil y se quitan sin perder piezas",()=>{
  const originales=["100000010660","012221100515","111112201323","023330330030","122223020242","001114102151"];
  assert.deepEqual(cast.map(o=>encode(o).color),originales);
  for (const color of originales) {
    const codigo={cuerpo:"retrato1",color};
    const base=decode(codigo);
    assert.equal(base.detail,0);
    const dibujos=new Set();
    for(let detail=0;detail<limits.detail;detail++){
      const sel=encode({...base,detail});
      const recibido=desdeSala(paraSala(sel));
      assert.equal(recibido.color.length,detail?13:12);
      assert.equal(recibido.cuerpo,detail?"retrato2":"retrato1");
      assert.deepEqual(decode(recibido),{...base,detail});
      assert.deepEqual(encode({...decode(recibido),detail:0}),codigo);
      dibujos.add(svg(recibido));
    }
    assert.equal(dibujos.size,limits.detail);
  }
});

test("Un código alterado no puede reutilizar otra versión ni salirse del catálogo",()=>{
  const base=encode(cast[1]).color;
  for (const color of [base,base+"0",base+"a0",base+"z",base+"<",base.toUpperCase()+"A"])
    assert.equal(decode({cuerpo:"retrato2",color}),null);
  const maximo=Object.fromEntries(Object.entries(limits).map(([k,n])=>[k,n-1]));
  const sel=encode(maximo);
  assert.deepEqual(decode(paraSala(sel)),maximo);
  for(const [k,n] of Object.entries(limits)) {
    assert.ok(n<=36);
    assert.equal(decode(encode({...maximo,[k]:n})),null,k);
  }
});

test("Cada pieza del vestidor dibuja una variante propia en la figura y en el retrato",()=>{
  for(const pet of [0,1]){
    const base={...cast[1],pet};
    for(const k of ["style","eye","mouth","detail","hat","lens","print"]){
      const bustos=new Set(), figuras=new Set();
      assert.ok(limits[k]>primerosNuevos[k]);
      for(let i=0;i<limits[k];i++){
        const o={...base,[k]:i};
        const {head,design}=portrait(o,true);
        assert.doesNotMatch(head+design,/undefined|NaN|<script/i);
        if(k==="print") assert.ok(polo(o).includes(design));
        bustos.add(svg(encode(o)));
        figuras.add(head+design);
      }
      assert.equal(bustos.size,limits[k],k);
      assert.equal(figuras.size,limits[k],k);
    }
  }
  assert.equal(new Set([...cast,...invitados].map(o=>svg(encode(o)))).size,cast.length+invitados.length);
  for(const base of invitados) assert.deepEqual(decode(paraSala(encode(base))),base);
});
