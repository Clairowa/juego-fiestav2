import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {capacidad, elegirParejas, mazoPartida, validar} from "../js/content-manager.js?v=19.7.0";
import {opciones, confirmarGrupo} from "../js/ajustes-partida.js?v=19.7.0";

const leer = ruta => JSON.parse(readFileSync(new URL("../data/" + ruta, import.meta.url), "utf8"));
const modo = leer("games.json").modos.find(m => m.id === "verdad-o-reto");
const items = modo.contenido.flatMap(f => leer("content/" + modo.id + "/" + f).items);

test("Se conservan los 90 retos originales y los 45 retos de adultos", () => {
  const retos = items.filter(i => i.type === "dare" && i.active);
  for (let n = 1; n <= 45; n++) {
    assert.ok(retos.some(i => i.id === "vr-adulto-" + String(n).padStart(3, "0") && i.intensity === 3));
  }
  for (let n = 1; n <= 90; n++) {
    assert.ok(retos.some(i => i.id === "vr-dare-" + String(n).padStart(3, "0") && i.intensity < 3));
  }
});

test("Cada combinación ofrece 30 pares de verdad y reto del nivel elegido sin repetir", () => {
  for (const modalidad of ["local", "online"]) for (const categoria of ["amigos","pareja","fiesta"]) {
    for (const intensidad of [1,2,3]) for (const jugadores of [2,15]) {
      const mazo = mazoPartida(items, {modalidad,categoria,intensidad,jugadores});
      assert.equal(capacidad(mazo), 30);
      const orden = elegirParejas(mazo, 30);
      assert.equal(new Set(orden.map(i => i.id)).size, 60);
      orden.forEach((i, k) => {
        assert.ok(i.category.includes(categoria));
        assert.equal(i.type, k % 2 ? "dare" : "truth");
        assert.equal(i.intensity, intensidad);
      });
    }
  }
});

test("Normal es el valor inicial y cancelar la confirmación bloquea +18", async () => {
  assert.equal(opciones().intensidad, 1);
  let salir,dialogo;
  const contexto={vigente:()=>true,alSalir:fn=>{salir=fn;}};
  const nivel={intensidad:3};
  globalThis.document={
    createElement:()=>({
      append(){},setAttribute(){},remove(){},showModal(){},
      close(valor){this.returnValue=valor;this.onclose();}
    }),
    body:{append:nodo=>{dialogo=nodo;}}
  };
  try {
    assert.equal(confirmarGrupo({intensidad:2},contexto),true);
    assert.equal(dialogo,undefined);
    const primera=confirmarGrupo(nivel,contexto);
    assert.equal(confirmarGrupo(nivel,contexto),false);
    dialogo.close();
    assert.equal(await primera,false);
    const segunda=confirmarGrupo(nivel,contexto);
    dialogo.close("si");
    assert.equal(await segunda,true);
    const tercera=confirmarGrupo(nivel,contexto);
    salir();
    assert.equal(await tercera,false);
  } finally { delete globalThis.document; }
});

test("El esquema mantiene las verdades y los retos +18 en sus propios archivos", () => {
  for (const [tipo, archivo] of [["truth", "verdades"], ["dare", "retos"]]) {
    const carta = items.find(i => i.intensity === 3 && i.type === tipo);
    const revisar = (item, ruta = archivo + "-adultos") =>
      validar({version:1, items:[item]}, modo.id, "data/" + ruta + ".json");
    assert.deepEqual(revisar(carta), []);
    assert.ok(revisar(carta, archivo).length);
    assert.ok(revisar({...carta, intensity:2}).length);
    assert.ok(revisar({...carta, type:tipo === "truth" ? "dare" : "truth"}).length);
  }
});
