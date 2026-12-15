import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script id="tema">([\s\S]+?)<\/script>/);

function iniciar(guardado, oscuro, bloqueado = false) {
  const raiz = { dataset: {}, style: {} };
  const barra = {};
  const sistema = {
    matches: oscuro,
    addEventListener(tipo, fn) { this[tipo] = fn; },
  };
  const window = { matchMedia: () => sistema };
  const datos = new Map([["fiesta-tema", guardado]]);
  const entorno = {
    window,
    document: {
      documentElement: raiz,
      querySelector: selector => selector === 'meta[name="theme-color"]' ? barra : null,
    },
    get localStorage() {
      if (bloqueado) throw Error("Sin almacenamiento");
      return { getItem: k => datos.get(k), setItem: (k,v) => datos.set(k,v) };
    },
  };
  runInNewContext(script[1], entorno);
  return {
    tema: window.fiestaTema, datos,
    cambiar(valor) { sistema.matches = valor; sistema.change(); },
    comprobar(tema) {
      assert.equal(raiz.dataset.theme, tema);
      assert.equal(raiz.style.colorScheme, tema);
      assert.equal(barra.content, tema === "dark" ? "#17181d" : "#fff3d6");
    },
  };
}

test("El tema se aplica antes del CSS y Automático sigue al dispositivo", () => {
  assert.ok(script.index < html.indexOf('rel="stylesheet"'));
  for (const valor of [null, "auto", "invalido"]) {
    const app = iniciar(valor, true);
    assert.equal(app.tema.opcion, "auto");
    app.comprobar("dark");
    app.cambiar(false);
    app.comprobar("light");
  }
});

test("Día y Noche persisten y prevalecen sobre el sistema hasta volver a Automático", () => {
  for (const modo of ["light", "dark"]) {
    const app = iniciar(null, false);
    app.tema.elegir(modo);
    assert.equal(app.datos.get("fiesta-tema"), modo);
    const recarga = iniciar(app.datos.get("fiesta-tema"), modo !== "dark");
    recarga.comprobar(modo);
    recarga.cambiar(true);
    recarga.cambiar(false);
    recarga.comprobar(modo);
    recarga.tema.elegir("auto");
    recarga.comprobar("light");
    recarga.cambiar(true);
    recarga.comprobar("dark");
  }
});

test("Sin almacenamiento se puede elegir el tema durante la sesión", () => {
  const app = iniciar(null, true, true);
  app.comprobar("dark");
  app.tema.elegir("light");
  app.comprobar("light");
  app.tema.elegir("invalido");
  app.comprobar("dark");
});
