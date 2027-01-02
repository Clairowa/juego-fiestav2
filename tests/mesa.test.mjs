import { pasosMesa } from "../js/guia-mesa.js?v=20.5.0";
import { progreso, transicion } from "../js/mesa-efectos.js?v=20.5.0";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crear, mover, pantalla } from "../js/mesa.js?v=20.5.0";
import { filtrar, validar } from "../js/content-manager.js?v=20.5.0";
import imp from "../games/el-impostor.js?v=20.5.0";
import bomba from "../games/bomba-de-palabras.js?v=20.5.0";
import conoce from "../games/cuanto-me-conoces.js?v=20.5.0";
import tabu from "../games/palabra-prohibida.js?v=20.5.0";

const leer = (f) =>
  JSON.parse(readFileSync(new URL("../data/" + f + ".json", import.meta.url)));
const modos = leer("games").modos.filter((x) => x.mesa);
function nuevo(j, n, online = true) {
  const m = modos.find(
    (x) =>
      x.id ===
      new Map([
        [imp, "el-impostor"],
        [bomba, "bomba-de-palabras"],
        [conoce, "cuanto-me-conoces"],
        [tabu, "palabra-prohibida"],
      ]).get(j),
  );
  const items = leer("content/" + m.id + "/mazo").items.filter(
    (i) => i.intensity === 1,
  );
  return crear(
    m,
    Array.from({ length: n }, (_, i) => "J" + i),
    items,
    online,
  );
}
const paso = (j, s, a = 0, t = "", now = 0) =>
  mover(j, s, s.i, s.rev, a, t, now);
test("Rangos de jugadores y suficientes cartas en cada filtro", () => {
  assert.equal(modos.length, 10);
  for (const m of modos) {
    if (m.sinMazo) {
      assert.equal(m.id,"fiesta-casino");
      for (const n of [m.min-1,m.max+1]) assert.throws(()=>crear(m,Array(n),[],false));
      continue;
    }
    const d = leer("content/" + m.id + "/mazo").items;
    for (const categoria of ["pareja", "amigos", "fiesta"])
      for (const intensidad of [1, 2]) {
        const cartas = filtrar(d, { categoria, intensidad, jugadores: m.max });
        assert.ok(cartas.length >= m.max);
        assert.ok(cartas.every((x) => x.intensity === intensidad));
      }
    for (const n of [m.min - 1, m.max + 1])
      assert.throws(() => crear(m, Array(n), d, false));
  }
});
test("Los roles y votos son privados. Segunda vuelta por mayoría y desempate restringido", () => {
  let s = paso(imp, nuevo(imp, 4, false));
  for (let i = 0; i < 4; i++) {
    assert.equal(pantalla(imp, s, (i + 1) % 4).note, undefined);
    assert.ok(
      !JSON.stringify(pantalla(imp, s, (i + 1) % 4)).includes(s.deck[0].text),
    );
    s = paso(imp, s);
  }
  for (let i = 0; i < 4; i++) s = paso(imp, s);
  for (const v of [0, 1, 0, 0]) s = paso(imp, s, v);
  assert.equal(s.lap, 2);
  for (let i = 0; i < 5; i++) s = paso(imp, s);
  for (const v of [0, 0, 0, 1]) {
    assert.ok(!imp.vista(s).buttons.includes(s.names[s.i]));
    s = paso(imp, s, v);
  }
  assert.deepEqual(s.pool, [0, 1]);
  s = paso(imp, s);
  for (const a of [0, 0, 0, 1]) s = paso(imp, s, a);
  assert.match(s.result, /Segundo empate/);
});
test("Impostor descubierto puede acertar o rendirse. Camuflado, doble y sorpresa", () => {
  const s = paso(imp, nuevo(imp, 6), 2);
  assert.equal(new Set(s.spies).size, 2);
  s.phase = "adivina";
  assert.match(paso(imp, s, 0, s.deck[0].text.toUpperCase()).result, /Acierto/);
  assert.match(paso(imp, s, 1).result, /grupo/);
  const c = paso(imp, nuevo(imp, 4), 1);
  c.i = c.spies[0];
  assert.ok(imp.vista(c).note.includes(c.deck[0].par));
  c.phase = "voto";
  c.spies = c.pool = [0, 1, 2, 3];
  c.i = 3;
  c.votes = [1, 0, 0];
  assert.match(paso(imp, c).result, /Todos/);
});
test("Bomba: dos vidas, no se repiten respuestas, gana el último. Plazo oculto", () => {
  let s = paso(bomba, paso(bomba, nuevo(bomba, 2)));
  assert.ok(s.end >= 20000 && s.end <= 45000);
  assert.equal(pantalla(bomba, s).clock, undefined);
  assert.equal(mover(bomba, s, 1, s.rev, 0, "pan"), undefined);
  assert.equal(mover(bomba, s, 0, s.rev - 1, 0, "pan"), undefined);
  s = paso(bomba, s, 0, "café");
  assert.equal(typeof paso(bomba, s, 0, "CAFE"), "string");
  for (let i = 0; i < 3; i++) {
    s = paso(bomba, s, 0, "otro", s.end);
    if (i !== 2) s = paso(bomba, s);
  }
  assert.equal(s.phase, "fin");
  assert.equal(s.lives[s.i], 1);
});
test("Conoces: predicciones ocultas, aciertos, pases y protagonistas equitativos", () => {
  let s = paso(conoce, nuevo(conoce, 3));
  for (let i = 0; i < 3; i++) {
    assert.equal(s.i, i);
    if (i === 1) {
      s = paso(conoce, s, conoce.vista(s).buttons.length - 1);
    } else {
      s = paso(conoce, s);
      assert.ok(!Object.hasOwn(pantalla(conoce, s), "answer"));
      s = paso(conoce, s);
      s = paso(conoce, s, 1);
      assert.equal(s.phase, "confirma");
      assert.equal(s.answer, undefined);
      s = paso(conoce, s, 0);
    }
    assert.equal(s.phase, "revela");
    s = paso(conoce, s);
  }
  assert.equal(s.phase, "fin");
  assert.deepEqual(s.points, [1, 1, 0]);
});
test("Palabra prohibida: privacidad, anulación, dos pases y alternancia cada 45 segundos", () => {
  let s = paso(tabu, nuevo(tabu, 5));
  for (let k = 0; k < 4; k++) {
    s = paso(tabu, s);
    assert.equal(s.i, k);
    assert.equal(s.end, 45000);
    assert.ok(
      !JSON.stringify(pantalla(tabu, s, (s.i + 1) % 5)).includes(
        s.deck[s.pos].text,
      ),
    );
    const p = s.pos;
    s = paso(tabu, s, 0, s.deck[s.pos].evitar[0]);
    assert.equal(s.pos, p + 1);
    s = paso(tabu, s, 3);
    s = paso(tabu, s, 3);
    assert.ok(!tabu.vista(s).buttons.includes("Pasar"));
    s = paso(tabu, s, 1);
    s = paso(tabu, s, 1, "", 45000);
  }
  assert.equal(s.phase, "fin");
  assert.deepEqual(s.points, [2, 2]);
});
test("Marcadores públicos sin filtrar las cartas, el rol o las predicciones", () => {
  const reloj = paso(tabu, paso(tabu, nuevo(tabu, 4)));
  const invitado = pantalla(tabu, reloj, 1);
  assert.equal(invitado.prohibidas, undefined);
  assert.deepEqual(invitado.panel.equipos, [
    [0, 2],
    [1, 3],
  ]);
  assert.equal(pantalla(tabu, reloj, 0).prohibidas.length, 5);
  let s = paso(conoce, nuevo(conoce, 3));
  s = paso(conoce, s, 0);
  assert.equal(pantalla(conoce, s).panel, undefined);
  s = paso(conoce, paso(conoce, s, 0), 1);
  s = paso(conoce, s, 0);
  assert.deepEqual(pantalla(conoce, s).panel.valores, [0, 1, 0]);
  assert.deepEqual(pantalla(conoce, s).panel.aciertos, ["J1"]);
  const b = paso(bomba, nuevo(bomba, 3));
  assert.deepEqual(pantalla(bomba, b).panel.valores, [2, 2, 2]);
  const i = paso(imp, nuevo(imp, 4));
  assert.equal(pantalla(imp, i, 1).panel, undefined);
  i.phase = "fin";
  i.result = "Final";
  assert.deepEqual(pantalla(imp, i, 1).panel.indices, i.spies);
});

test("Palabra prohibida: región, intensidad y temas se combinan sin mezclar mazos", () => {
  const { items } = leer("content/palabra-prohibida/mazo");
  assert.equal(items.length, 272);
  assert.equal(new Set(items.map(i => i.text.toLowerCase())).size, 272);
  const temas = ["comida", "diario", "jerga", "fiesta", "estudio", "lugares"];
  for (const region of ["general", "pe"]) {
    for (const intensidad of [1, 2]) {
      assert.equal(items.filter(i => i.region === region && i.intensity === intensidad).length, 68);
      for (const categoria of ["amigos", "fiesta", "pareja"]) {
        for (const modalidad of ["online", "local"]) {
          const base = { categoria, modalidad, intensidad, jugadores: 4 };
          const todos = filtrar(items, { ...base, region: "mezcla", temas: [] });
          assert.deepEqual(todos, filtrar(items, base));
          for (const seleccion of [...temas.map(t => [t]), ["diario", "jerga"]]) {
            const cartas = filtrar(items, { ...base, region, temas: seleccion });
            assert.ok(cartas.length);
            assert.deepEqual(cartas, todos.filter(i => i.region === region && seleccion.includes(i.tema)));
          }
        }
      }
    }
  }
});

test("Palabra prohibida: el esquema rechaza regiones desconocidas y vetos vacíos o repetidos", () => {
  const carta = leer("content/palabra-prohibida/mazo").items[0];
  const errores = cambio => validar({ version: 1, items: [{ ...carta, ...cambio }] }, carta.game);
  assert.deepEqual(errores({ region: "pe" }), []);
  assert.ok(errores({ region: "mezcla" }).length);
  assert.ok(errores({ tema: " " }).length);
  for (const termino of [" ", " A ", null]) {
    assert.ok(errores({ evitar: ["a", "b", "c", "d", termino] }).length);
  }
});

test("Cada variante ofrece retos equilibrados antes del reloj y una misión solo al equipo perdedor", () => {
  const datos = leer("content/misiones");
  for (const online of [false, true]) {
    for (const variante of [0, 1, 2, 3]) {
      for (const ganador of [0, 1, -1]) {
        let s = paso(tabu, nuevo(tabu, 4, online), variante, "", variante);
        const retos = [];
        for (let turno = 0; turno < 4; turno++) {
          const d = pantalla(tabu, s).dinamica;
          assert.equal(!!s.end, false);
          if (d) {
            assert.deepEqual(d, pantalla(tabu, structuredClone(s), (s.i + 1) % 4).dinamica);
            assert.equal(d.grupo, s.tipo);
            const lista = datos["palabra-prohibida"][d.grupo];
            retos.push(lista[d.indice % lista.length]);
          }
          s = paso(tabu, s);
          assert.equal(s.end, 45000);
          assert.equal(pantalla(tabu, s).dinamica, undefined);
          if (turno % 2 === ganador) s = paso(tabu, s, tabu.vista(s).buttons.indexOf("Acierto"));
          s = paso(tabu, s, -1, "", 45000);
        }
        assert.equal(retos.length, 2);
        assert.equal(new Set(retos).size, 2);
        const final = pantalla(tabu, s).dinamica;
        if (ganador < 0) assert.equal(final, undefined);
        else {
          assert.equal(final.grupo, "grupo");
          assert.ok(final.titulo.endsWith(ganador === 0 ? "Luna" : "Sol"));
          assert.ok(datos.grupo[final.indice % datos.grupo.length]);
        }
      }
    }
  }
});

test("Bomba: 228 categorías únicas con sabor peruano y nombres en ambas intensidades", () => {
  const { items } = leer("content/bomba-de-palabras/mazo");
  assert.equal(items.length, 228);
  assert.equal(new Set(items.map(x => x.text)).size, items.length);
  for (const intensidad of [1, 2]) {
    for (const categoria of ["amigos", "pareja", "fiesta"]) {
      const cartas = filtrar(items, { intensidad, categoria, jugadores: 2 });
      assert.ok(cartas.filter(x => x.region === "pe").length >= cartas.length * 0.4);
      assert.ok(cartas.some(x => x.text.includes("[nombre]")));
      assert.ok(cartas.every(x => x.intensity === intensidad && x.tema));
    }
  }
});

test("Bomba: el nombre es literal y no cambia con el pase ni la reconexión", () => {
  const s = nuevo(bomba, 2);
  s.names = ["Ana", "<b>$&</b>"];
  s.deck = [{ ...s.deck[0], text: "Planes de [nombre]" }];
  const encendida = paso(bomba, paso(bomba, s));
  const pasada = paso(bomba, encendida, 0, "viajar");
  for (const estado of [encendida, pasada, JSON.parse(JSON.stringify(pasada))]) {
    for (const i of [0, 1]) {
      assert.equal(pantalla(bomba, estado, i).title, "Planes de <b>$&</b>");
      assert.equal(pantalla(bomba, estado, i).clock, undefined);
    }
  }
  const siguiente = paso(bomba, paso(bomba, pasada, -1, "", pasada.end));
  assert.equal(pantalla(bomba, siguiente).title, "Planes de Ana");
});

test("Bomba: la consigna pertenece a quien pierde vida, también en la última explosión", () => {
  const modo = modos.find(m => m.id === "bomba-de-palabras");
  const retos = leer("content/misiones")[modo.id].explosion;
  const cartas = leer("content/" + modo.id + "/mazo").items.slice(0, 30);
  for (const online of [true, false]) {
    for (const consignas of [true, false]) {
      for (const variante of [0, 1, 2]) {
        const nombres = Array.from({ length: 15 }, (_, i) => "J" + i);
        let s = paso(bomba, crear(modo, nombres, cartas, online, { consignas }), variante);
        const vistas = new Set();
        assert.equal(pantalla(bomba, s).dinamica, undefined);
        while (s.phase !== "fin") {
          s = paso(bomba, s);
          assert.equal(pantalla(bomba, s).dinamica, undefined);
          const { i, end, lives } = s;
          s = paso(bomba, s, -1, "", end);
          assert.equal(s.lives[i], lives[i] - 1);
          const d = pantalla(bomba, s).dinamica;
          if (!consignas) assert.equal(d, undefined);
          else {
            assert.equal(d.titulo, "Consigna opcional · " + nombres[i]);
            assert.deepEqual(d, pantalla(bomba, s, i).dinamica);
            const texto = retos[d.indice % retos.length];
            assert.ok(texto && !vistas.has(texto));
            vistas.add(texto);
          }
        }
        assert.equal(s.lives.filter(Boolean).length, 1);
      }
    }
  }
});

test("Bomba sin plazo visible ni efectos repetidos al reconectar", () => {
  const s = paso(bomba, paso(bomba, nuevo(bomba, 3, false)));
  const v = pantalla(bomba, s);
  const sig = paso(bomba, s);
  const pase = pantalla(bomba, sig);
  assert.equal(sig.end, s.end);
  for (const vista of [v, pase, pantalla(bomba, paso(bomba, paso(bomba, nuevo(bomba, 3))), 1)]) {
    assert.equal(vista.efecto, undefined);
    assert.equal(vista.clock, undefined);
    assert.equal(vista.end, undefined);
  }
  assert.equal(progreso(0, s.end, s.end / 2), .5);
  assert.equal(progreso(0, s.end, -1), 1);
  assert.equal(progreso(0, s.end, s.end + 1), 0);
  assert.equal(transicion(null, pase), "");
  assert.equal(transicion(v, pase), "pase");
  assert.equal(transicion(pase, { ...pase }), "");
  const fin = pantalla(bomba, paso(bomba, sig, 0, "", s.end));
  assert.equal(transicion(pase, fin), "explosion");
  assert.equal(fin.efecto, undefined);
});

test("Tabú distingue pista, nueva carta y equipo sin enviar palabras en el efecto", () => {
  const s = paso(tabu, paso(tabu, nuevo(tabu, 4)));
  const v = pantalla(tabu, s, 1);
  const pista = paso(tabu, s, 0, "xyz");
  assert.equal(transicion(v, pantalla(tabu, pista, 1)), "");
  for (const [a, accion] of [[1, "acierto"], [2, "anular"], [3, "pasar"]]) {
    const otra = pantalla(tabu, paso(tabu, pista, a), 1);
    assert.equal(transicion(v, otra), accion);
    assert.deepEqual(otra.efecto, { carta: s.pos + 1, accion, pases: accion==="pasar" ? 1 : 2 });
    assert.equal(otra.clock, v.clock);
  }
  assert.equal(transicion(v, pantalla(tabu, paso(tabu, s, 1, "", s.end))), "equipo");
});

test("Resurrección se ofrece una sola vez, respeta el pase y la opción de consignas", () => {
  for (const online of [true, false]) {
    const s = paso(bomba, paso(bomba, nuevo(bomba, 2, online)));
    s.lives = [1, 2];
    s.eventos = { tasas:{rescate:100}, vistos:[], ronda:0, ultima:-3, semilla:1 };
    const explotar = estado => paso(bomba,estado,-1,"",estado.end);
    const rescate = explotar(s);
    assert.equal(rescate.phase,"rescate");
    assert.equal(rescate.i,0);
    assert.equal(pantalla(bomba,rescate,1).buttons.length,0);
    const pasa = paso(bomba,rescate,1);
    assert.equal(pasa.phase,"fin");
    assert.equal(pasa.i,1);
    const vuelve = paso(bomba,rescate,0);
    assert.equal(vuelve.phase,"prepara");
    assert.deepEqual(vuelve.lives,[1,2]);
    assert.equal(explotar({...s,consignas:false}).phase,"fin");
    assert.equal(explotar({...s,eventos:{...s.eventos,vistos:["rescate"]}}).phase,"fin");
  }
});

test("Letra sorpresa comparte la letra de la bomba y oculta el plazo", () => {
  const s = paso(bomba, paso(bomba, nuevo(bomba, 3), 1));
  for (const i of [0, 1, 2]) {
    const vista = pantalla(bomba, s, i);
    assert.match(vista.letra, /^[AEIORSLN]$/);
    assert.equal(vista.letra, s.letra);
    assert.equal(vista.clock, undefined);
    assert.equal(vista.end, undefined);
  }
});

test("El avatar de la predicción corresponde al protagonista y solo llega al actor", () => {
  for (const online of [false, true]) {
    const secreto = paso(conoce, nuevo(conoce, 3, online));
    const predice = paso(conoce, secreto);
    assert.notEqual(predice.i, secreto.i);
    for (const s of [secreto, predice]) {
      assert.equal(pantalla(conoce, s).sobre, secreto.i);
      assert.equal(pantalla(conoce, s).protagonista, secreto.names[secreto.i]);
      const espera = pantalla(conoce, s, (s.i + 1) % 3);
      assert.equal(espera.protagonista, undefined);
      assert.equal(espera.note, undefined);
      assert.deepEqual(espera.buttons, []);
    }
  }
});

test("Las ayudas de mesa distinguen las dos variantes de predicción y dejan libres los turnos cronometrados", () => {
  for (const {id,guia} of modos.filter(m=>!["el-sospechoso","paranoia","fiesta-casino"].includes(m.id))) {
    const ruta=pasosMesa(id,{fase:"inicio"},guia);
    assert.ok(ruta.pasos.every(([titulo,texto])=>titulo && texto),id);
    assert.equal(pasosMesa(id,{clock:1234},guia),undefined);
    assert.equal(pasosMesa(id,{fin:true},guia),undefined);
    if (id==="bomba-de-palabras") assert.equal(pasosMesa(id,{fase:"bomba"},guia),undefined);
    if (id==="cuanto-me-conoces") {
      for (const [fase,actual] of [["predice","Predicciones"],["escribe","Escritura"],["autoria","Puntos"]]) {
        const {pasos,indice}=pasosMesa(id,{fase},guia);
        assert.equal(pasos[indice][0],actual);
      }
    }
  }
});

test("El impostor anuncia la pista actual y excluye el autovoto también de los retratos", () => {
  let s=paso(imp,nuevo(imp,4,false));
  for(let i=0;i<4;i++) s=paso(imp,s);
  for(let numero=1;numero<=4;numero++) {
    assert.deepEqual(pantalla(imp,s).efecto,{numero,total:4});
    s=paso(imp,s);
  }
  for(let i=0;i<4;i++) s=paso(imp,s,1);
  s=paso(imp,s);
  for(let i=0;i<4;i++) {
    const v=pantalla(imp,s);
    assert.deepEqual(v.efecto.candidatos.map(k=>s.names[k]),v.buttons);
    assert.ok(!v.efecto.candidatos.includes(i));
    s=paso(imp,s);
  }
});

test("Mazos para representar, descubrir y dibujar sin claves repetidas entre niveles", () => {
  for (const [id,minimo] of [["charadas",90],["quien-soy",90],["el-impostor",90],["dibuja-y-adivina",105]]) {
    const cartas=leer("content/"+id+"/mazo").items.filter(c=>c.active);
    const clave=t=>t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"");
    for (const nivel of [1,2]) assert.ok(cartas.filter(c=>c.intensity===nivel).length>=minimo,id);
    assert.equal(new Set(cartas.map(c=>clave(c.text))).size,cartas.length,id);
    if(id==="el-impostor") for (const c of cartas) assert.notEqual(clave(c.text),clave(c.par));
  }
});
