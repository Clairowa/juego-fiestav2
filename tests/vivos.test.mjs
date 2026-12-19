import test from "node:test";
import assert from "node:assert/strict";
import {cast,decode,encode} from "../js/portrait.js";
import {figure,expresion,modes,ganadores} from "../js/figuras.js";

test("Cada gesto conserva el vestidor sin modificar el perfil",()=>{
  for(const modelo of cast){
    const perfil=encode(modelo);
    const original=decode(perfil);
    modes.forEach(([, ,eye,mouth],k)=>{
      assert.deepEqual(decode(expresion(perfil,k)),{...original,eye,mouth});
      assert.doesNotMatch(figure(perfil,k),/undefined|NaN|class="crown"/);
    });
    assert.deepEqual(decode(perfil),original);
    assert.match(figure(perfil,0,true),/class="crown"/);
  }
});

test("El podio respeta empates, equipos y supervivencia",()=>{
  assert.deepEqual(ganadores({valores:[2,2,0]}),[0,1]);
  assert.deepEqual(ganadores({valores:[2,2]}),[]);
  assert.deepEqual(ganadores({valores:[2,3],equipos:[[0,2],[1,3]]}),[1,3]);
  assert.deepEqual(ganadores({tipo:"vidas",valores:[0,1]},1),[1]);
  assert.deepEqual(ganadores(null),[]);
});
