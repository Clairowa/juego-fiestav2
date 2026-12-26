import test from "node:test";
import assert from "node:assert/strict";

// Historial mínimo para comprobar el enrutador sin Firebase ni navegador.
const entradas = [];
let popstate;
globalThis.history = {
  get state() { return entradas.at(-1); },
  replaceState(m) { entradas.splice(-1, 1, m); },
  pushState(m) { entradas.push(m); },
  back() {
    assert.ok(entradas.length > 1);
    entradas.pop();
    popstate({state: this.state});
  }
};
globalThis.window = { history, addEventListener(_, fn) { popstate = fn; } };
globalThis.matchMedia = () => ({matches: true});
const app = { classList: {remove() {}}, dataset: {}, replaceChildren() {} };
globalThis.document = {getElementById: () => app};
const {ir, registrar, regresar, panelDePantalla} = await import("../js/navigation.js?v=19.9.0");
for (const nombre of ["menu", "catalogo", "local-jugadores", "sala-nueva", "modalidad"]) {
  registrar(nombre, (_, datos) => { app.datos = datos; });
}

test("Volver desde el acceso directo y desde Jugar no duplica pantallas", async () => {
  await ir("menu");
  await ir("local-jugadores");
  await regresar("menu");
  assert.equal(entradas.length, 1);
  await ir("modalidad");
  await ir("local-jugadores", {desdeModalidad: true});
  await regresar("modalidad");
  assert.equal(app.dataset.screen, "modalidad");
  await regresar("menu");
  assert.equal(entradas.length, 1);
});

test("Se conserva la ficha de reglas al volver de jugadores o de crear sala", async () => {
  await ir("menu", {}, {reemplazar: true});
  const ficha = {consulta: true, reglas: "verdad-o-reto"};
  await ir("catalogo", {consulta: true});
  await ir("catalogo", ficha);
  await ir("local-jugadores", {juegoGuia: ficha.reglas});
  await regresar("catalogo");
  assert.deepEqual(app.datos, ficha);
  await ir("sala-nueva");
  await regresar("menu");
  assert.deepEqual(app.datos, ficha);
  await regresar("catalogo");
  assert.deepEqual(app.datos, {consulta: true});
  await regresar("menu");
  assert.equal(entradas.length, 1);
});

test("Atrás cierra Unirme sobre el catálogo sin volver a dibujarlo ni guardar el código", async () => {
  let abrir, cerrar, pintados = 0, cierres = 0;
  registrar("juegos", (_, datos, contexto) => {
    pintados++;
    abrir = panelDePantalla(contexto, salir => {
      cerrar = salir;
      return () => { cierres++; };
    });
  });
  const vista = { modalidad: "online", destacado: "a-o-b", y: 134 };
  await ir("menu", {}, { reemplazar: true });
  await ir("juegos", vista);
  const inicio = entradas.length;
  abrir({ codigo: "ABCD", auto: true });
  abrir();
  assert.equal(entradas.length, inicio + 1);
  assert.equal(history.state.panel, true);
  assert.deepEqual(history.state.d, vista);
  history.back();
  assert.equal(cierres, 1);
  abrir();
  cerrar();
  assert.equal(cierres, 2);
  assert.equal(pintados, 1);
  assert.deepEqual(history.state.d, vista);
  await regresar("menu");
  assert.equal(app.dataset.screen, "menu");
});

test("Entrar reemplaza el panel y volver no repite el intento de conexión", async () => {
  let abrir, intentos = 0, cierres = 0;
  registrar("inicio", (_, datos, contexto) => {
    abrir = panelDePantalla(contexto, () => {
      intentos++;
      return () => { cierres++; };
    });
  });
  registrar("lobby", () => {});
  await ir("inicio", {}, { reemplazar: true });
  abrir();
  await ir("lobby", { codigo: "MESA" }, { reemplazar: true });
  assert.equal(cierres, 1);
  assert.equal(history.state.anterior, "inicio");
  await regresar("inicio");
  assert.equal(app.dataset.screen, "inicio");
  assert.equal(intentos, 1);
  assert.ok(!history.state.panel);
});
